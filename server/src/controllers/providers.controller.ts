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
