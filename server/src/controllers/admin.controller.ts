import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import { db } from "../config/db.ts";

type ServiceInput = {
	providerId: string;
	categoryId: number;
	name: string;
	description: string | null;
	price: number;
	durationMinutes: number;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isOptionalText(value: unknown, maxLength: number): value is string | null | undefined {
	return value === undefined || value === null || (typeof value === "string" && value.trim().length <= maxLength);
}

function isValidPrice(value: unknown): value is number {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000;
}

function isValidDuration(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 1440;
}

function respondWithAdminError(res: Response, error: unknown, context: string): void {
	console.error(context, error);
	const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
	if (code === "23505") {
		res.status(409).json({ success: false, message: "Tài khoản này đã được thiết lập nhà cung cấp" });
		return;
	}
	if (code === "23503") {
		res.status(400).json({ success: false, message: "Nhà cung cấp hoặc danh mục không hợp lệ" });
		return;
	}
	res.status(500).json({ success: false, message: "Không thể hoàn tất thao tác quản trị lúc này" });
}

function validateServiceInput(input: Record<string, unknown>): input is Record<string, unknown> & ServiceInput {
	return (
		typeof input.providerId === "string" &&
		UUID_REGEX.test(input.providerId) &&
		typeof input.categoryId === "number" &&
		Number.isInteger(input.categoryId) &&
		input.categoryId > 0 &&
		typeof input.name === "string" &&
		input.name.trim().length > 0 &&
		input.name.trim().length <= 150 &&
		isOptionalText(input.description, 2000) &&
		isValidPrice(input.price) &&
		isValidDuration(input.durationMinutes)
	);
}

export async function getAdminCategories(_req: Request, res: Response): Promise<void> {
	try {
		const result = await db.query(
			"SELECT id, name FROM categories ORDER BY name, id",
		);
		res.setHeader("Cache-Control", "private, no-store");
		res.json({ success: true, data: result.rows });
	} catch (error: unknown) {
		respondWithAdminError(res, error, "Lỗi khi tải danh mục quản trị:");
	}
}

export async function getProviderApplications(_req: Request, res: Response): Promise<void> {
	try {
		const result = await db.query(
			`SELECT provider.id::text AS id, provider.name AS "providerName",
			        provider.description AS "providerDescription", provider.address,
			        account.full_name AS "applicantName", account.email, account.phone,
			        category.id AS "categoryId", category.name AS category,
			        service.name AS "serviceName", service.description AS "serviceDescription",
			        service.price::text AS "servicePrice",
			        service.duration_minutes AS "durationMinutes"
			 FROM providers AS provider
			 JOIN users AS account ON account.id = provider.user_id
			 JOIN categories AS category ON category.id = provider.category_id
			 LEFT JOIN services AS service ON service.provider_id = provider.id
			 WHERE provider.status = 'pending'
			   AND account.role = 'provider' AND account.status = 'pending'
			 ORDER BY provider.created_at, provider.id`,
		);
		res.setHeader("Cache-Control", "private, no-store");
		res.json({ success: true, data: result.rows });
	} catch (error: unknown) {
		respondWithAdminError(res, error, "Lỗi khi tải hồ sơ nhà cung cấp chờ duyệt:");
	}
}

export async function getAdminProviders(_req: Request, res: Response): Promise<void> {
	try {
		const result = await db.query(
			`SELECT provider.id::text AS id, provider.name, provider.status,
			        category.name AS category, account.full_name AS "accountName",
			        account.email, count(service.id)::int AS "serviceCount"
			 FROM providers AS provider
			 JOIN users AS account ON account.id = provider.user_id
			 JOIN categories AS category ON category.id = provider.category_id
			 LEFT JOIN services AS service ON service.provider_id = provider.id
			 GROUP BY provider.id, provider.name, provider.status, category.name,
			          account.full_name, account.email
			 ORDER BY provider.created_at DESC, provider.id`,
		);
		res.setHeader("Cache-Control", "private, no-store");
		res.json({ success: true, data: result.rows });
	} catch (error: unknown) {
		respondWithAdminError(res, error, "Lỗi khi tải danh sách nhà cung cấp:");
	}
}

export async function updateProviderApplicationStatus(req: Request, res: Response): Promise<void> {
	const providerId = req.params.providerId;
	const status = req.body?.status;
	if (typeof providerId !== "string" || !UUID_REGEX.test(providerId) || (status !== "active" && status !== "blocked")) {
		res.status(400).json({ success: false, message: "Thông tin duyệt hồ sơ không hợp lệ" });
		return;
	}

	let client: PoolClient | undefined;
	let transactionOpen = false;
	try {
		client = await db.connect();
		await client.query("BEGIN");
		transactionOpen = true;

		const provider = await client.query(
			`SELECT id, user_id FROM providers
			 WHERE id = $1 AND status = 'pending'
			 FOR UPDATE`,
			[providerId],
		);
		if (!provider.rowCount) {
			await client.query("ROLLBACK");
			transactionOpen = false;
			res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ đang chờ duyệt" });
			return;
		}

		const nextUserStatus = status === "active" ? "active" : "blocked";
		await client.query(
			"UPDATE providers SET status = $1, updated_at = now() WHERE id = $2",
			[status, providerId],
		);
		const userUpdate = await client.query(
			`UPDATE users
			 SET role = 'provider', status = $1, token_version = token_version + 1, updated_at = now()
			 WHERE id = $2 AND role = 'provider' AND status = 'pending'`,
			[nextUserStatus, provider.rows[0].user_id],
		);
		if (!userUpdate.rowCount) {
			await client.query("ROLLBACK");
			transactionOpen = false;
			res.status(409).json({ success: false, message: "Tài khoản không còn ở trạng thái chờ duyệt" });
			return;
		}
		const services = await client.query(
			"UPDATE services SET status = $1 WHERE provider_id = $2",
			[status === "active" ? "active" : "inactive", providerId],
		);
		if (status === "active" && !services.rowCount) {
			await client.query("ROLLBACK");
			transactionOpen = false;
			res.status(409).json({ success: false, message: "Hồ sơ chưa có dịch vụ để kích hoạt" });
			return;
		}
		await client.query("COMMIT");
		transactionOpen = false;
		res.json({
			success: true,
			message: status === "active" ? "Đã duyệt và kích hoạt nhà cung cấp" : "Đã từ chối hồ sơ nhà cung cấp",
			data: { providerId, status },
		});
	} catch (error: unknown) {
		if (client && transactionOpen) {
			try {
				await client.query("ROLLBACK");
			} catch (rollbackError: unknown) {
				console.error("Lỗi khi hoàn tác duyệt hồ sơ nhà cung cấp:", rollbackError);
			}
		}
		respondWithAdminError(res, error, "Lỗi khi cập nhật hồ sơ nhà cung cấp:");
	} finally {
		client?.release();
	}
}

export async function createAdminService(req: Request, res: Response): Promise<void> {
	const input = req.body as Record<string, unknown> | null;
	if (!input || !validateServiceInput(input)) {
		res.status(400).json({ success: false, message: "Thông tin dịch vụ không hợp lệ" });
		return;
	}

	try {
		const result = await db.query(
			`INSERT INTO services (provider_id, category_id, name, description, price, duration_minutes)
			 SELECT provider.id, $2, $3, $4, $5, $6
			 FROM providers AS provider
			 JOIN users AS account ON account.id = provider.user_id
			 WHERE provider.id = $1 AND provider.status = 'active'
			   AND account.role = 'provider' AND account.status = 'active'
			 RETURNING id::text AS id, name, price::text AS price,
			        duration_minutes AS "durationMinutes", status`,
			[
				input.providerId,
				input.categoryId,
				input.name.trim(),
				typeof input.description === "string" ? input.description.trim() || null : null,
				input.price,
				input.durationMinutes,
			],
		);
		if (result.rows.length === 0) {
			res.status(404).json({ success: false, message: "Không tìm thấy nhà cung cấp đang hoạt động" });
			return;
		}
		res.status(201).json({ success: true, data: result.rows[0] });
	} catch (error: unknown) {
		respondWithAdminError(res, error, "Lỗi khi tạo dịch vụ:");
	}
}
