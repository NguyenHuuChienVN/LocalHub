export type AdminCategory = {
	id: number;
	name: string;
};

export type AdminProvider = {
	id: string;
	name: string;
	status: "pending" | "active" | "blocked";
	category: string;
	accountName: string;
	email: string;
	serviceCount: number;
};

export type AdminProviderApplication = {
	id: string;
	providerName: string;
	providerDescription: string | null;
	address: string | null;
	applicantName: string;
	email: string;
	phone: string | null;
	categoryId: number;
	category: string;
	serviceName: string;
	serviceDescription: string | null;
	servicePrice: string;
	durationMinutes: number | null;
};

export type AdminProviderSetup = {
	categories: AdminCategory[];
	applications: AdminProviderApplication[];
	providers: AdminProvider[];
};

export type AdminServiceInput = {
	providerId: string;
	categoryId: number;
	name: string;
	description: string;
	price: number;
	durationMinutes: number;
};

type ApiResponse<T> = {
	success: boolean;
	message?: string;
	data?: T;
};

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

async function adminRequest<T>(token: string, path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${API_BASE_URL}${path}`, {
		...init,
		cache: "no-store",
		headers: {
			...(init?.body ? { "Content-Type": "application/json" } : {}),
			Authorization: `Bearer ${token}`,
			...init?.headers,
		},
	});
	const result = await response.json().catch(() => null) as ApiResponse<T> | null;
	if (!response.ok || !result?.success || result.data === undefined) {
		throw new Error(result?.message || "Không thể hoàn tất thao tác quản trị. Vui lòng thử lại.");
	}
	return result.data;
}

export async function getAdminProviderSetup(token: string): Promise<AdminProviderSetup> {
	const [categories, applications, providers] = await Promise.all([
		adminRequest<AdminCategory[]>(token, "/admin/categories"),
		adminRequest<AdminProviderApplication[]>(token, "/admin/provider-applications"),
		adminRequest<AdminProvider[]>(token, "/admin/providers"),
	]);
	return { categories, applications, providers };
}

export function createAdminService(token: string, service: AdminServiceInput): Promise<unknown> {
	return adminRequest(token, "/admin/services", {
		method: "POST",
		body: JSON.stringify(service),
	});
}

export function updateAdminProviderStatus(
	token: string,
	providerId: string,
	status: "active" | "blocked",
): Promise<void> {
	return adminRequest<void>(token, `/admin/providers/${encodeURIComponent(providerId)}/status`, {
		method: "PATCH",
		body: JSON.stringify({ status }),
	});
}
