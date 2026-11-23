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

export type PublicProvider = {
	id: string;
	name: string;
	description: string | null;
	address: string | null;
	phone: string | null;
	category: string;
	serviceCount: number;
};

export type PublicProviderDetail = PublicProvider & {
	registeredAt: string;
	services: PublicService[];
};

export type PublicService = {
	id: string;
	name: string;
	description: string | null;
	price: number;
	durationMinutes: number;
	categoryId?: number;
	category: string;
	providerId: string;
	provider: string;
	address?: string | null;
	providerDescription?: string | null;
	rating?: number;
	reviewCount?: number;
};

export type PublicServiceReview = {
	name: string;
	rating: number;
	comment: string;
	createdAt?: string;
};

export type PublicCatalogStats = {
	providerCount: number;
	completedBookingCount: number;
	reviewCount: number;
	averageRating: number;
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

export function getPublicProviders(query = ""): Promise<PublicProvider[]> {
	const params = new URLSearchParams();
	if (query.trim()) params.set("q", query.trim());
	const suffix = params.size > 0 ? `?${params.toString()}` : "";
	return providerRequest(`/providers/catalog${suffix}`);
}

export function getPublicProvider(providerId: string): Promise<PublicProviderDetail> {
	return providerRequest(`/providers/catalog/${encodeURIComponent(providerId)}`);
}

export function getPublicServices(query = "", category = ""): Promise<PublicService[]> {
	const params = new URLSearchParams();
	if (query.trim()) params.set("q", query.trim());
	if (category && category !== "all") params.set("category", category);
	const suffix = params.size > 0 ? `?${params.toString()}` : "";
	return providerRequest(`/providers/catalog/services${suffix}`);
}

export function getPublicServiceReviews(serviceId: string): Promise<PublicServiceReview[]> {
	return providerRequest(`/providers/catalog/services/${encodeURIComponent(serviceId)}/reviews`);
}

export function getPublicCatalogStats(): Promise<PublicCatalogStats> {
	return providerRequest("/providers/catalog/stats");
}
