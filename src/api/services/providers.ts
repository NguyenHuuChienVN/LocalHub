export type ProviderRegistrationCategory = {
	id: number;
	name: string;
};

export type ProviderRegistrationInput = {
	fullName: string;
	email: string;
	password: string;
	phone: string;
	providerName: string;
	providerDescription: string;
	address: string;
	categoryId: number;
	serviceName: string;
	serviceDescription: string;
	servicePrice: number;
	durationMinutes: number;
};

type ApiResponse<T> = {
	success: boolean;
	message?: string;
	data?: T;
};

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

async function providerRequest<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${API_BASE_URL}${path}`, {
		...init,
		headers: {
			...(init?.body ? { "Content-Type": "application/json" } : {}),
			...init?.headers,
		},
	});
	const result = await response.json().catch(() => null) as ApiResponse<T> | null;
	if (!response.ok || !result?.success) {
		throw new Error(result?.message || "Không thể hoàn tất đăng ký nhà cung cấp. Vui lòng thử lại.");
	}
	return result.data as T;
}

export function getProviderRegistrationCategories(): Promise<ProviderRegistrationCategory[]> {
	return providerRequest("/providers/categories", { cache: "no-store" });
}

export function registerProvider(input: ProviderRegistrationInput): Promise<void> {
	return providerRequest("/providers/register", {
		method: "POST",
		body: JSON.stringify(input),
	});
}
