type LoginApiResponse = {
	success: boolean;
	message: string;
	data?: {
		token: string;
		serverInstanceId: string;
		user: {
			email: string;
			full_name: string;
			role?: string;
			phone?: string | null;
			avatar_url?: string | null;
			date_of_birth?: string | null;
			gender?: "male" | "female" | "other" | null;
			city?: string | null;
			district?: string | null;
			address_line?: string | null;
			bio?: string | null;
		};
	};
};

type RegisterApiResponse = {
	success: boolean;
	message: string;
};

export type LoginResult = {
	email: string;
	name: string;
	token: string;
	role?: string;
	serverInstanceId: string;
	phone?: string | null;
	avatarUrl?: string | null;
	birthDate?: string | null;
	gender?: "male" | "female" | "other" | null;
	city?: string | null;
	district?: string | null;
	address?: string | null;
	bio?: string | null;
};

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

export async function getServerInstanceId(signal?: AbortSignal): Promise<string> {
	const response = await fetch(`${API_BASE_URL}/session/status`, { signal });
	const result = await response.json().catch(() => null) as {
		success?: boolean;
		data?: { serverInstanceId?: string };
	} | null;

	if (!response.ok || !result?.success || !result.data?.serverInstanceId) {
		throw new Error("Không thể xác nhận phiên máy chủ.");
	}

	return result.data.serverInstanceId;
}

export async function loginWithIdentifier(identifier: string, password: string): Promise<LoginResult> {
	const response = await fetch(`${API_BASE_URL}/auth/login`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ identifier, password }),
	});
	const result = await response.json().catch(() => null) as LoginApiResponse | null;

	if (!response.ok || !result?.success || !result.data?.token || !result.data.serverInstanceId || !result.data.user) {
		throw new Error(result?.message || "Đăng nhập thất bại. Vui lòng thử lại.");
	}

	return {
		email: result.data.user.email,
		name: result.data.user.full_name,
		token: result.data.token,
		role: result.data.user.role,
		serverInstanceId: result.data.serverInstanceId,
		phone: result.data.user.phone,
		avatarUrl: result.data.user.avatar_url,
		birthDate: result.data.user.date_of_birth,
		gender: result.data.user.gender,
		city: result.data.user.city,
		district: result.data.user.district,
		address: result.data.user.address_line,
		bio: result.data.user.bio,
	};
}

export async function logoutFromServer(token: string): Promise<void> {
	const response = await fetch(`${API_BASE_URL}/auth/logout`, {
		method: "POST",
		headers: { Authorization: `Bearer ${token}` },
	});
	const result = await response.json().catch(() => null) as { success?: boolean; message?: string } | null;

	if (!response.ok || !result?.success) {
		throw new Error(result?.message || "Không thể đăng xuất. Vui lòng thử lại.");
	}
}

export async function registerWithEmail(fullName: string, email: string, password: string, phone?: string): Promise<void> {
	const response = await fetch(`${API_BASE_URL}/auth/register`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ fullName, email, password, phone }),
	});
	const result = await response.json().catch(() => null) as RegisterApiResponse | null;

	if (!response.ok || !result?.success) {
		throw new Error(result?.message || "Đăng ký thất bại. Vui lòng thử lại.");
	}
}