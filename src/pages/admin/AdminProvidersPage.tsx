import { useCallback, useEffect, useState } from "react";
import {
	createAdminService,
	getAdminProviderSetup,
	updateAdminProviderStatus,
	type AdminCategory,
	type AdminProvider,
	type AdminProviderApplication,
} from "../../api/services/admin";
import { getAuthUser } from "../../features/auth/authStorage";

type SetupData = {
	categories: AdminCategory[];
	applications: AdminProviderApplication[];
	providers: AdminProvider[];
};

const emptySetup: SetupData = { categories: [], applications: [], providers: [] };

export default function AdminProvidersPage() {
	const [token] = useState(() => getAuthUser()?.token ?? "");
	const [setup, setSetup] = useState(emptySetup);
	const [isLoading, setIsLoading] = useState(true);
	const [isCreatingService, setIsCreatingService] = useState(false);
	const [updatingId, setUpdatingId] = useState<string | null>(null);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	const refreshSetup = useCallback(async () => {
		if (!token) {
			setError("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
			setIsLoading(false);
			return;
		}
		try {
			setSetup(await getAdminProviderSetup(token));
		} catch (loadError) {
			setError(loadError instanceof Error ? loadError.message : "Không thể tải dữ liệu quản trị.");
		} finally {
			setIsLoading(false);
		}
	}, [token]);

	useEffect(() => {
		void refreshSetup();
	}, [refreshSetup]);

	async function reviewApplication(providerId: string, status: "active" | "blocked") {
		setError("");
		setNotice("");
		setUpdatingId(providerId);
		try {
			await updateAdminProviderStatus(token, providerId, status);
			setNotice(status === "active" ? "Đã duyệt hồ sơ. Nhà cung cấp có thể đăng nhập." : "Đã từ chối hồ sơ.");
			await refreshSetup();
		} catch (requestError) {
			setError(requestError instanceof Error ? requestError.message : "Không thể cập nhật hồ sơ.");
		} finally {
			setUpdatingId(null);
		}
	}

	async function submitService(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setNotice("");
		setIsCreatingService(true);
		const formElement = event.currentTarget;
		const form = new FormData(formElement);
		try {
			await createAdminService(token, {
				providerId: String(form.get("providerId")),
				categoryId: Number(form.get("serviceCategoryId")),
				name: String(form.get("serviceName")),
				description: String(form.get("serviceDescription") ?? ""),
				price: Number(form.get("servicePrice")),
				durationMinutes: Number(form.get("durationMinutes")),
			});
			formElement.reset();
			setNotice("Đã thêm dịch vụ.");
			await refreshSetup();
		} catch (submitError) {
			setError(submitError instanceof Error ? submitError.message : "Không thể thêm dịch vụ.");
		} finally {
			setIsCreatingService(false);
		}
	}

	const activeProviders = setup.providers.filter((provider) => provider.status === "active");

	return (
		<main className="min-h-[calc(100vh-136px)] bg-slate-50 px-4 py-8 text-slate-900 sm:px-8 sm:py-10">
			<div className="mx-auto max-w-5xl">
				<header>
					<p className="text-sm font-bold text-blue-600">Quản trị hệ thống</p>
					<h1 className="mt-1 text-2xl font-black">Hồ sơ nhà cung cấp</h1>
					<p className="mt-2 text-sm text-slate-600">Nhà cung cấp tự đăng ký bằng biểu mẫu riêng. Tại đây admin duyệt hồ sơ và quản lý dịch vụ.</p>
				</header>

				{error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
				{notice && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700" role="status">{notice}</p>}

				{isLoading ? <p className="py-12 text-center text-sm text-slate-500">Đang tải dữ liệu...</p> : <>
					<section className="mt-6">
						<div className="flex items-center justify-between gap-3">
							<h2 className="text-lg font-black">Hồ sơ chờ duyệt</h2>
							<span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{setup.applications.length}</span>
						</div>
						{setup.applications.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-sm text-slate-500">Chưa có hồ sơ nhà cung cấp nào đang chờ duyệt.</p> : (
							<div className="mt-3 space-y-3">
								{setup.applications.map((application) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={application.id}>
									<div className="flex flex-wrap items-start justify-between gap-4">
										<div>
											<h3 className="font-black">{application.providerName}</h3>
											<p className="mt-1 text-sm text-slate-600">{application.applicantName} · {application.email}{application.phone ? ` · ${application.phone}` : ""}</p>
											<p className="mt-1 text-sm text-slate-500">{application.category}{application.address ? ` · ${application.address}` : ""}</p>
										</div>
										<span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Chờ duyệt</span>
									</div>
									{application.providerDescription && <p className="mt-3 text-sm text-slate-600">{application.providerDescription}</p>}
									<div className="mt-4 rounded-lg bg-slate-50 p-4">
										<p className="font-bold">{application.serviceName}</p>
										<p className="mt-1 text-sm text-slate-600">
											{new Intl.NumberFormat("vi-VN").format(Number(application.servicePrice))}đ
											{application.durationMinutes ? ` · ${application.durationMinutes} phút` : ""}
										</p>
										{application.serviceDescription && <p className="mt-2 text-sm text-slate-500">{application.serviceDescription}</p>}
									</div>
									<div className="mt-4 flex justify-end gap-2">
										<button className="min-h-10 rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50" disabled={updatingId === application.id} onClick={() => void reviewApplication(application.id, "blocked")} type="button">Từ chối</button>
										<button className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50" disabled={updatingId === application.id} onClick={() => void reviewApplication(application.id, "active")} type="button">{updatingId === application.id ? "Đang xử lý..." : "Duyệt hồ sơ"}</button>
									</div>
								</article>)}
							</div>
						)}
					</section>

					<section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
						<h2 className="text-lg font-black">Thêm dịch vụ cho nhà cung cấp</h2>
						{activeProviders.length === 0 ? <p className="mt-2 text-sm text-slate-500">Cần có nhà cung cấp đã được duyệt trước khi thêm dịch vụ.</p> : (
							<form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void submitService(event)}>
								<label className="text-sm font-semibold text-slate-700">Nhà cung cấp
									<select className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" name="providerId" required>
										{activeProviders.map((provider) => <option key={provider.id} value={provider.id}>{provider.name} ({provider.accountName})</option>)}
									</select>
								</label>
								<label className="text-sm font-semibold text-slate-700">Danh mục
									<select className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" name="serviceCategoryId" required>
										{setup.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
									</select>
								</label>
								<label className="text-sm font-semibold text-slate-700">Tên dịch vụ
									<input className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" maxLength={150} name="serviceName" required />
								</label>
								<label className="text-sm font-semibold text-slate-700">Giá (đồng)
									<input className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" min={0} max={100000000} name="servicePrice" required step={1000} type="number" />
								</label>
								<label className="text-sm font-semibold text-slate-700">Thời lượng (phút)
									<input className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" min={1} max={1440} name="durationMinutes" required type="number" defaultValue={60} />
								</label>
								<label className="text-sm font-semibold text-slate-700 sm:col-span-2">Mô tả dịch vụ
									<textarea className="mt-1.5 min-h-20 w-full rounded-lg border border-slate-300 p-3 font-normal" maxLength={2000} name="serviceDescription" />
								</label>
								<div className="sm:col-span-2">
									<button className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60" disabled={isCreatingService} type="submit">{isCreatingService ? "Đang thêm..." : "Thêm dịch vụ"}</button>
								</div>
							</form>
						)}
					</section>

					<section className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
						<div className="border-b border-slate-100 px-5 py-4"><h2 className="font-black">Nhà cung cấp hiện có</h2></div>
						{setup.providers.length === 0 ? <p className="px-5 py-8 text-sm text-slate-500">Chưa có nhà cung cấp trong cơ sở dữ liệu.</p> : (
							<div className="divide-y divide-slate-100">
								{setup.providers.map((provider) => <article className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" key={provider.id}>
									<div><h3 className="font-bold">{provider.name}</h3><p className="mt-1 text-sm text-slate-500">{provider.accountName} · {provider.email} · {provider.category}</p></div>
									<span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{provider.status} · {provider.serviceCount} dịch vụ</span>
								</article>)}
							</div>
						)}
					</section>
				</>}
			</div>
		</main>
	);
}
