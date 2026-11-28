import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";

process.env.NODE_ENV = "test";

let app: Awaited<typeof import("../src/app.ts")>["app"];
let db: Awaited<typeof import("../src/config/db.ts")>["db"];
let baseUrl = "";
let server: import("node:http").Server;

before(async () => {
	({ app } = await import("../src/app.ts"));
	({ db } = await import("../src/config/db.ts"));
	server = app.listen(0, "127.0.0.1");
	await once(server, "listening");
	const address = server.address() as AddressInfo;
	baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
	await new Promise<void>((resolve, reject) => {
		server.close((error) => error ? reject(error) : resolve());
	});
	await db.end();
});

async function request(path: string, method = "GET", token?: string, body?: unknown) {
	const response = await fetch(`${baseUrl}${path}`, {
		method,
		headers: {
			...(token ? { Authorization: `Bearer ${token}` } : {}),
			...(body ? { "Content-Type": "application/json" } : {}),
		},
		body: body ? JSON.stringify(body) : undefined,
	});
	return {
		status: response.status,
		body: await response.json() as { success?: boolean; message?: string; data?: unknown },
	};
}

test("health, categories, public catalog and public stats respond", async () => {
	const health = await fetch(baseUrl.replace("/api", "") + "/api/health");
	assert.equal(health.status, 200);
	assert.equal((await health.json() as { success: boolean }).success, true);

	const categories = await request("/providers/categories");
	assert.equal(categories.status, 200);
	assert.equal((categories.body.data as unknown[]).length > 0, true);

	const providers = await request("/providers/catalog");
	assert.equal(providers.status, 200);

	const stats = await request("/providers/catalog/stats");
	assert.equal(stats.status, 200);
	assert.ok((stats.body.data as object));
});

test("admin approves provider and full booking review flow works", async () => {
	const suffix = randomUUID();
	const password = `Test-${suffix}-Aa1`;
	const adminEmail = `admin-mvp-${suffix}@example.invalid`;
	const providerEmail = `provider-mvp-${suffix}@example.invalid`;
	const customerEmail = `customer-mvp-${suffix}@example.invalid`;
	let adminId: string | null = null;
	let providerProfileId: string | null = null;
	let customerId: string | null = null;
	let bookingId: string | null = null;
	let cancelledBookingId: string | null = null;

	try {
		const adminRegister = await request("/auth/register", "POST", undefined, {
			fullName: "MVP Admin Test",
			email: adminEmail,
			password,
			phone: `+1555${Date.now().toString().slice(-7)}`,
		});
		assert.equal(adminRegister.status, 201);

		const adminRow = await db.query("SELECT id FROM users WHERE email = $1", [adminEmail]);
		adminId = adminRow.rows[0].id;
		await db.query(
			"UPDATE users SET role = 'admin', status = 'active', token_version = token_version + 1, updated_at = now() WHERE id = $1",
			[adminId],
		);

		const categories = await request("/providers/categories");
		const categoryId = (categories.body.data as Array<{ id: number }>)[0].id;
		const providerRegister = await request("/providers/register", "POST", undefined, {
			fullName: "MVP Provider Test",
			email: providerEmail,
			password,
			phone: `+1554${Date.now().toString().slice(-7)}`,
			providerName: `MVP Provider ${suffix.slice(0, 8)}`,
			providerDescription: "MVP integration test",
			address: "MVP test address",
			categoryId,
			serviceName: "MVP test service",
			serviceDescription: "MVP integration service",
			servicePrice: 25000,
			durationMinutes: 60,
		});
		assert.equal(providerRegister.status, 201);

		const providerRow = await db.query(
			`SELECT provider.id::text AS id
			 FROM providers AS provider
			 JOIN users AS account ON account.id = provider.user_id
			 WHERE account.email = $1`,
			[providerEmail],
		);
		providerProfileId = providerRow.rows[0].id;

		const adminLogin = await request("/auth/login", "POST", undefined, { identifier: adminEmail, password });
		assert.equal(adminLogin.status, 200);
		const adminToken = (adminLogin.body.data as { token: string }).token;

		const applications = await request("/admin/provider-applications", "GET", adminToken);
		assert.equal(applications.status, 200);

		const approve = await request(`/admin/providers/${providerProfileId}/status`, "PATCH", adminToken, { status: "active" });
		assert.equal(approve.status, 200);

		const providerLogin = await request("/auth/login", "POST", undefined, { identifier: providerEmail, password });
		assert.equal(providerLogin.status, 200);
		const providerToken = (providerLogin.body.data as { token: string }).token;

		const customerRegister = await request("/auth/register", "POST", undefined, {
			fullName: "MVP Customer Test",
			email: customerEmail,
			password,
			phone: `+1553${Date.now().toString().slice(-7)}`,
		});
		assert.equal(customerRegister.status, 201);
		const customerRow = await db.query("SELECT id FROM users WHERE email = $1", [customerEmail]);
		customerId = customerRow.rows[0].id;

		const customerLogin = await request("/auth/login", "POST", undefined, { identifier: customerEmail, password });
		assert.equal(customerLogin.status, 200);
		const customerToken = (customerLogin.body.data as { token: string }).token;

		const publicServices = await request("/providers/catalog/services");
		assert.equal(publicServices.status, 200);
		const serviceRows = publicServices.body.data as Array<{ id: string; name: string }>;
		const service = serviceRows.find((row) => row.name === "MVP test service");
		assert.ok(service);

		const createBooking = await request("/bookings", "POST", customerToken, {
			serviceId: service.id,
			date: "2026-12-31",
			time: "10:30",
			location: "MVP test location",
			notes: "MVP integration test",
		});
		assert.equal(createBooking.status, 201);
		bookingId = (createBooking.body.data as { id: string }).id;

		assert.equal((await request(`/provider/bookings/${bookingId}/status`, "PATCH", providerToken, { status: "confirmed" })).status, 200);
		assert.equal((await request(`/provider/bookings/${bookingId}/status`, "PATCH", providerToken, { status: "completed" })).status, 200);
		assert.equal((await request(`/bookings/${bookingId}/review`, "POST", customerToken, { rating: 5, comment: "MVP test review" })).status, 200);

		const publicReviews = await request(`/providers/catalog/services/${service.id}/reviews`);
		assert.equal(publicReviews.status, 200);
		assert.equal(
			(publicReviews.body.data as Array<{ comment: string }>).some((review) => review.comment === "MVP test review"),
			true,
		);

		const bookingToCancel = await request("/bookings", "POST", customerToken, {
			serviceId: service.id,
			date: "2026-12-31",
			time: "12:00",
			location: "MVP cancellation test location",
			notes: "MVP cancellation test",
		});
		assert.equal(bookingToCancel.status, 201);
		cancelledBookingId = (bookingToCancel.body.data as { id: string }).id;

		const cancelResponse = await request(`/bookings/${cancelledBookingId}/cancel`, "PATCH", customerToken);
		assert.equal(cancelResponse.status, 200);
		assert.equal((cancelResponse.body.data as { status: string }).status, "cancelled");
		assert.equal((await request(`/bookings/${cancelledBookingId}/cancel`, "PATCH", customerToken)).status, 409);

		const customerBookings = await request("/bookings", "GET", customerToken);
		assert.equal(
			(customerBookings.body.data as Array<{ id: string; status: string }>)
				.some((booking) => booking.id === cancelledBookingId && booking.status === "cancelled"),
			true,
		);
	} finally {
		const client = await db.connect();
		let cleanupError: unknown = null;
		try {
			await client.query("BEGIN");
			if (bookingId) await client.query("DELETE FROM service_bookings WHERE id = $1::bigint", [bookingId]);
			if (cancelledBookingId) await client.query("DELETE FROM service_bookings WHERE id = $1::bigint", [cancelledBookingId]);
			if (providerProfileId) {
				await client.query("DELETE FROM services WHERE provider_id = $1", [providerProfileId]);
				await client.query("DELETE FROM providers WHERE id = $1", [providerProfileId]);
				await client.query("DELETE FROM users WHERE email = $1", [providerEmail]);
			}
			if (customerId) await client.query("DELETE FROM users WHERE id = $1", [customerId]);
			if (adminId) await client.query("DELETE FROM users WHERE id = $1", [adminId]);
			await client.query("COMMIT");
		} catch (error) {
			await client.query("ROLLBACK");
			cleanupError = error;
		} finally {
			client.release();
		}
		if (cleanupError) console.error("MVP test cleanup warning:", cleanupError);
	}
});
