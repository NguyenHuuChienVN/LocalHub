import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import type { PoolClient } from "pg";
import { db } from "../config/db.ts";
import { checkAntiSpam, clearSuccessfulAttempt } from "../utils/antiSpam";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?\d{7,15}$/;

function isOptionalText(value: unknown, maxLength: number): value is string | null | undefined {
	return value === undefined || value === null || (typeof value === "string" && value.trim().length <= maxLength);
}

function isValidPrice(value: unknown): value is number {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000;
}

function isValidDuration(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 1440;
}

export async function getProviderRegistrationCategories(_req: Request, res: Response): Promise<void> {
	try {
		const result = await db.query("SELECT id, name FROM categories ORDER BY name, id");
		res.setHeader("Cache-Control", "public, max-age=300");
		res.json({ success: true, data: result.rows });
	} catch (error: unknown) {
		console.error("Lỗi khi tải danh mục đăng ký nhà cung cấp:", error);
		res.status(500).json({ success: false, message: "Không thể tải danh mục. Vui lòng thử lại" });
	}
}

export async function getPublicCatalogStats(_req: Request, res: Response): Promise<void> {
	try {
		const result = await db.query(
			`SELECT
				(SELECT count(*)::int FROM providers WHERE status = 'active') AS "providerCount",
				(SELECT count(*)::int FROM service_bookings WHERE status = 'completed') AS "completedBookingCount",
				(SELECT count(*)::int FROM service_bookings WHERE review_rating IS NOT NULL) AS "reviewCount",
				(SELECT COALESCE(AVG(review_rating), 0)::float FROM service_bookings WHERE review_rating IS NOT NULL) AS "averageRating"`,
		);
		res.setHeader("Cache-Control", "public, max-age=60");
		res.json({ success: true, data: result.rows[0] });
	} catch (error: unknown) {
		console.error("Lỗi khi tải thống kê công khai:", error);
		res.status(500).json({ success: false, message: "Không thể tải thống kê" });
	}
}

export async function getPublicServices(req: Request, res: Response): Promise<void> {
	const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
	const category = typeof req.query.category === "string" ? req.query.category.trim().slice(0, 100) : "";
	try {
		const result = await db.query(
			`SELECT service.id::text AS id, service.name, service.description,
			        service.price::text AS price, service.duration_minutes AS "durationMinutes",
			        category.id AS "categoryId", category.name AS category,
			        provider.id::text AS "providerId", provider.name AS provider,
			        provider.address, provider.description AS "providerDescription",
			        COALESCE(review_stats.rating, 0)::float AS rating,
			        COALESCE(review_stats.count, 0)::int AS "reviewCount"
			 FROM services AS service
			 JOIN providers AS provider ON provider.id = service.provider_id
			 JOIN users AS account ON account.id = provider.user_id
			 JOIN categories AS category ON category.id = service.category_id
			 LEFT JOIN (
			     SELECT service_key,
			            AVG(review_rating)::float AS rating,
			            COUNT(*)::int AS count
			     FROM service_bookings
			     WHERE review_rating IS NOT NULL
			     GROUP BY service_key
			 ) AS review_stats ON review_stats.service_key = service.id::text
			 WHERE service.status = 'active'
			   AND provider.status = 'active'
			   AND account.role = 'provider' AND account.status = 'active'
			   AND ($1 = '' OR (
			        service.name ILIKE '%' || $1 || '%' OR
			        provider.name ILIKE '%' || $1 || '%' OR
			        category.name ILIKE '%' || $1 || '%'
			   ))
			   AND ($2 = '' OR category.name = $2)
			 ORDER BY service.created_at DESC, service.id`,
			[query, category],
		);
		res.setHeader("Cache-Control", "public, max-age=60");
		res.json({
			success: true,
			data: result.rows.map((row) => ({
				...row,
				price: Number(row.price),
			})),
		});
	} catch (error: unknown) {
		console.error("Lỗi khi tải dịch vụ công khai:", error);
		res.status(500).json({ success: false, message: "Không thể tải danh sách dịch vụ" });
	}
}

export async function getProviderCatalog(req: Request, res: Response): Promise<void> {
	const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
	try {
		const result = await db.query(
			`SELECT provider.id::text AS id, provider.name, provider.description,
			        provider.address, provider.phone,
			        category.name AS category,
			        count(service.id)::int AS "serviceCount"
			 FROM providers AS provider
			 JOIN users AS account ON account.id = provider.user_id
			 JOIN categories AS category ON category.id = provider.category_id
			 LEFT JOIN services AS service ON service.provider_id = provider.id
			      AND service.status = 'active'
			 WHERE provider.status = 'active'
			   AND account.role = 'provider' AND account.status = 'active'
			   AND ($1 = '' OR (
			        provider.name ILIKE '%' || $1 || '%' OR
			        category.name ILIKE '%' || $1 || '%' OR
			        provider.address ILIKE '%' || $1 || '%'
			   ))
			 GROUP BY provider.id, provider.name, provider.description, provider.address,
			          provider.phone, category.name
			 ORDER BY provider.created_at DESC, provider.id`,
			[query],
		);
		res.setHeader("Cache-Control", "public, max-age=60");
		res.json({ success: true, data: result.rows });
	} catch (error: unknown) {
		console.error("Lỗi khi tải danh sách nhà cung cấp công khai:", error);
		res.status(500).json({ success: false, message: "Không thể tải danh sách nhà cung cấp" });
	}
}

export async function getPublicServiceReviews(req: Request, res: Response): Promise<void> {
		const serviceId = req.params.serviceId;
		if (typeof serviceId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(serviceId)) {
			res.status(400).json({ success: false, message: "Mã dịch vụ không hợp lệ" });
			return;
		}
		try {
			const result = await db.query(
				`SELECT account.full_name AS name,
				        booking.review_rating AS rating,
				        booking.review_comment AS comment,
				        booking.updated_at AS "createdAt"
				 FROM service_bookings AS booking
				 JOIN users AS account ON account.id = booking.customer_uuid
				 WHERE booking.service_key = $1
				   AND booking.review_rating IS NOT NULL
				   AND booking.review_comment IS NOT NULL
				 ORDER BY booking.updated_at DESC, booking.id DESC
				 LIMIT 100`,
				[serviceId],
			);
			res.setHeader("Cache-Control", "public, max-age=60");
			res.json({ success: true, data: result.rows });
		} catch (error: unknown) {
			console.error("Lỗi khi tải đánh giá dịch vụ:", error);
			res.status(500).json({ success: false, message: "Không thể tải đánh giá dịch vụ" });
		}
	}

export async function getProviderDetail(req: Request, res: Response): Promise<void> {
	const providerId = req.params.providerId;
	if (typeof providerId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(providerId)) {
		res.status(400).json({ success: false, message: "Mã nhà cung cấp không hợp lệ" });
		return;
	}
	try {
		const provider = await db.query(
			`SELECT provider.id::text AS id, provider.name, provider.description,
			        provider.address, provider.phone, provider.created_at AS "registeredAt",
			        category.name AS category
			 FROM providers AS provider
			 JOIN users AS account ON account.id = provider.user_id
			 JOIN categories AS category ON category.id = provider.category_id
			 WHERE provider.id = $1 AND provider.status = 'active'
			   AND account.role = 'provider' AND account.status = 'active'`,
			[providerId],
		);
		if (!provider.rowCount) {
			res.status(404).json({ success: false, message: "Không tìm thấy nhà cung cấp" });
			return;
		}
		const services = await db.query(
			`SELECT service.id::text AS id, service.name, service.description,
			        service.price::text AS price, service.duration_minutes AS "durationMinutes",
			        category.name AS category
			 FROM services AS service
			 JOIN categories AS category ON category.id = service.category_id
			 WHERE service.provider_id = $1 AND service.status = 'active'
			 ORDER BY service.created_at DESC, service.id`,
			[providerId],
		);
		res.setHeader("Cache-Control", "public, max-age=60");
		res.json({
			success: true,
			data: {
				...provider.rows[0],
				registeredAt: provider.rows[0].registeredAt,
				services: services.rows.map((row) => ({ ...row, price: Number(row.price) })),
			},
		});
	} catch (error: unknown) {
		console.error("Lỗi khi tải hồ sơ nhà cung cấp công khai:", error);
		res.status(500).json({ success: false, message: "Không thể tải hồ sơ nhà cung cấp" });
	}
}

export async function registerProvider(req: Request, res: Response): Promise<void> {
	const {
		fullName,
		email,
		password,
		phone,
		providerName,
		providerDescription,
		address,
		categoryId,
		serviceName,
		serviceDescription,
		servicePrice,
		durationMinutes,
	} = req.body ?? {};

	if (
		typeof fullName !== "string" ||
		!fullName.trim() ||
		fullName.trim().length > 100 ||
		typeof email !== "string" ||
		typeof password !== "string" ||
		typeof phone !== "string" ||
		!PHONE_REGEX.test(phone.trim()) ||
		typeof providerName !== "string" ||
		!providerName.trim() ||
		providerName.trim().length > 150 ||
		!isOptionalText(providerDescription, 2000) ||
		!isOptionalText(address, 250) ||
		typeof categoryId !== "number" ||
		!Number.isInteger(categoryId) ||
		categoryId <= 0 ||
		typeof serviceName !== "string" ||
		!serviceName.trim() ||
		serviceName.trim().length > 150 ||
		!isOptionalText(serviceDescription, 2000) ||
		!isValidPrice(servicePrice) ||
		!isValidDuration(durationMinutes)
	) {
		res.status(400).json({ success: false, message: "Vui lòng kiểm tra lại thông tin đăng ký nhà cung cấp" });
		return;
	}

	const normalizedEmail = email.trim().toLowerCase();
	if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 255) {
		res.status(400).json({ success: false, message: "Email không hợp lệ" });
		return;
	}
	if (password.length < 6 || Buffer.byteLength(password, "utf-8") > 72) {
		res.status(400).json({ success: false, message: "Mật khẩu phải từ 6 ký tự trở lên" });
		return;
	}
	if (fullName.trim().length < 2) {
		res.status(400).json({ success: false, message: "Họ tên phải có ít nhất 2 ký tự" });
		return;
	}

	const antiSpamCheck = checkAntiSpam(req, normalizedEmail);
	if (!antiSpamCheck.allowed) {
		res.status(429).json({
			success: false,
			message: antiSpamCheck.message ?? "Quá nhiều lần thử. Vui lòng thử lại sau",
		});
		return;
	}

	let client: PoolClient | undefined;
	let transactionOpen = false;
	try {
		const passwordHash = await bcrypt.hash(password, 10);
		client = await db.connect();
		await client.query("BEGIN");
		transactionOpen = true;

		const category = await client.query("SELECT id FROM categories WHERE id = $1", [categoryId]);
		if (!category.rowCount) {
			await client.query("ROLLBACK");
			transactionOpen = false;
			res.status(400).json({ success: false, message: "Danh mục không tồn tại" });
			return;
		}

		const user = await client.query(
			`INSERT INTO users (full_name, email, password_hash, phone, role, status)
			 VALUES ($1, $2, $3, $4, 'provider', 'pending')
			 RETURNING id`,
			[fullName.trim(), normalizedEmail, passwordHash, phone.trim()],
		);
		const provider = await client.query(
			`INSERT INTO providers (user_id, category_id, name, description, phone, address, status)
			 VALUES ($1, $2, $3, $4, $5, $6, 'pending')
			 RETURNING id`,
			[
				user.rows[0].id,
				categoryId,
				providerName.trim(),
				typeof providerDescription === "string" ? providerDescription.trim() || null : null,
				phone.trim(),
				typeof address === "string" ? address.trim() || null : null,
			],
		);
		await client.query(
			`INSERT INTO services (provider_id, category_id, name, description, price, duration_minutes, status)
			 VALUES ($1, $2, $3, $4, $5, $6, 'inactive')`,
			[
				provider.rows[0].id,
				categoryId,
				serviceName.trim(),
				typeof serviceDescription === "string" ? serviceDescription.trim() || null : null,
				servicePrice,
				durationMinutes,
			],
		);

		await client.query("COMMIT");
		transactionOpen = false;
		clearSuccessfulAttempt(req, normalizedEmail);
		res.status(201).json({
			success: true,
			message: "Đã nhận hồ sơ. Tài khoản provider sẽ được kích hoạt sau khi quản trị viên duyệt.",
		});
	} catch (error: unknown) {
		if (client && transactionOpen) {
			try {
				await client.query("ROLLBACK");
			} catch (rollbackError: unknown) {
				console.error("Lỗi khi hoàn tác hồ sơ nhà cung cấp:", rollbackError);
			}
		}
		console.error("Lỗi khi đăng ký nhà cung cấp:", error);
		if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
			res.status(409).json({ success: false, message: "Email đã được đăng ký" });
			return;
		}
		res.status(500).json({ success: false, message: "Không thể gửi hồ sơ lúc này. Vui lòng thử lại" });
	} finally {
		client?.release();
	}
}
