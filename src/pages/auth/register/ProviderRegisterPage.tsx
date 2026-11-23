import { BriefcaseBusiness, CircleCheck, Clock3, DollarSign, Eye, EyeOff, FileText, Heart, LayoutGrid, LockKeyhole, Mail, MapPin, Phone, ShieldCheck, Store, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import logo from "../../../assets/images/logo-nha.png";
import { getProviderRegistrationCategories, registerProvider, type ProviderRegistrationCategory } from "../../../api/services/providers";

export default function ProviderRegisterPage() {
	const [categories, setCategories] = useState<ProviderRegistrationCategory[]>([]);
	const [isLoadingCategories, setIsLoadingCategories] = useState(true);
	const [categoryLoadAttempt, setCategoryLoadAttempt] = useState(0);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [registrationComplete, setRegistrationComplete] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [categoriesError, setCategoriesError] = useState("");
	const [error, setError] = useState("");

	useEffect(() => {
		let isMounted = true;
		setIsLoadingCategories(true);
		setCategoriesError("");
		void getProviderRegistrationCategories()
			.then((items) => {
				if (isMounted) setCategories(items);
			})
			.catch((loadError: unknown) => {
				if (isMounted) setCategoriesError(loadError instanceof Error ? loadError.message : "Không thể tải danh mục dịch vụ.");
			})
			.finally(() => {
				if (isMounted) setIsLoadingCategories(false);
			});
		return () => { isMounted = false; };
	}, [categoryLoadAttempt]);

	async function submitRegistration(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setIsSubmitting(true);
		const form = new FormData(event.currentTarget);
		const password = String(form.get("password"));
		if (password !== String(form.get("confirmPassword"))) {
			setError("Mật khẩu xác nhận không khớp.");
			setIsSubmitting(false);
			return;
		}

		try {
			await registerProvider({
				fullName: String(form.get("fullName")),
				email: String(form.get("email")),
				phone: String(form.get("phone")),
				password,
				providerName: String(form.get("providerName")),
				providerDescription: String(form.get("providerDescription") ?? ""),
				address: String(form.get("address") ?? ""),
				categoryId: Number(form.get("categoryId")),
				serviceName: String(form.get("serviceName")),
				serviceDescription: String(form.get("serviceDescription") ?? ""),
				servicePrice: Number(form.get("servicePrice")),
				durationMinutes: Number(form.get("durationMinutes")),
			});
			setRegistrationComplete(true);
		} catch (submitError) {
			setError(submitError instanceof Error ? submitError.message : "Không thể gửi hồ sơ nhà cung cấp.");
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 sm:py-10">
			<section className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
				<div className="text-center">
					<img className="mx-auto h-14 w-14 object-contain" src={logo} alt="LocalHub" />
					<h1 className="mt-2 text-2xl font-black">Local<span className="text-blue-600">-Hub</span></h1>
				</div>

				<div aria-label="Loại tài khoản" className="mx-auto mt-7 grid max-w-md grid-cols-2 rounded-lg bg-slate-100 p-1" role="tablist">
					<Link aria-selected={false} className="rounded-md px-3 py-2 text-center text-sm font-bold text-slate-600 hover:text-blue-700" role="tab" to="/register">Tài khoản khách hàng</Link>
					<Link aria-selected={true} className="rounded-md bg-white px-3 py-2 text-center text-sm font-bold text-blue-700 shadow-sm" role="tab" to="/register/provider">Tài khoản nhà cung cấp</Link>
				</div>

				<header className="mt-7 text-center">
					<h2 className="text-2xl font-black">Đăng ký nhà cung cấp</h2>
					<p className="mt-2 text-sm text-slate-600">Tạo tài khoản provider riêng và gửi hồ sơ chờ LocalHub xét duyệt.</p>
				</header>

				{registrationComplete ? (
					<div className="mt-6 rounded-xl bg-emerald-50 p-5 text-center" role="status">
						<h3 className="font-bold text-emerald-900">Đã nhận hồ sơ đăng ký</h3>
						<p className="mt-2 text-sm leading-6 text-emerald-800">Tài khoản và dịch vụ đang chờ admin duyệt. Bạn có thể đăng nhập sau khi hồ sơ được kích hoạt.</p>
						<Link className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700" to="/">Về trang chủ</Link>
					</div>
				) : (
					<form className="mt-6 space-y-4" onSubmit={(event) => void submitRegistration(event)}>
						{categoriesError && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
							<span>{categoriesError}</span>
							<button className="font-bold underline disabled:opacity-60" disabled={isLoadingCategories} onClick={() => setCategoryLoadAttempt((attempt) => attempt + 1)} type="button">{isLoadingCategories ? "Đang tải..." : "Thử tải lại danh mục"}</button>
						</div>}
						<fieldset className="grid gap-x-4 gap-y-3 border-b border-slate-100 pb-4 sm:grid-cols-2">
							<legend className="sr-only">Thông tin tài khoản</legend>
							<div className="mb-1 flex items-center gap-3 sm:col-span-2">
								<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white"><UserRound className="h-5 w-5" /></span>
								<div><h3 className="text-sm font-black">Thông tin tài khoản</h3><p className="text-xs text-slate-500">Thông tin đăng nhập cơ bản của bạn</p></div>
							</div>
							<label className="text-xs font-semibold">Họ và tên <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><UserRound aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input autoComplete="name" className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" maxLength={100} name="fullName" placeholder="Nhập họ và tên đầy đủ..." required /></div>
							</label>
							<label className="text-xs font-semibold">Số điện thoại <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><Phone aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input autoComplete="tel" className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" inputMode="tel" name="phone" placeholder="Nhập số điện thoại..." required type="tel" /></div>
							</label>
							<label className="text-xs font-semibold">Email <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><Mail aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input autoComplete="email" className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" maxLength={255} name="email" placeholder="Nhập email của bạn..." required type="email" /></div>
							</label>
							<label className="text-xs font-semibold">Mật khẩu <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input autoComplete="new-password" className="h-9 w-full rounded-lg border border-slate-300 py-2 pl-9 pr-10 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" minLength={6} name="password" placeholder="Nhập mật khẩu..." required type={showPassword ? "text" : "password"} /><button aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500" onClick={() => setShowPassword((visible) => !visible)} type="button">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
							</label>
							<label className="text-xs font-semibold">Xác nhận mật khẩu <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input autoComplete="new-password" className="h-9 w-full rounded-lg border border-slate-300 py-2 pl-9 pr-10 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" minLength={6} name="confirmPassword" placeholder="Nhập lại mật khẩu..." required type={showConfirmPassword ? "text" : "password"} /><button aria-label={showConfirmPassword ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500" onClick={() => setShowConfirmPassword((visible) => !visible)} type="button">{showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
							</label>
						</fieldset>

						<fieldset className="grid gap-x-4 gap-y-3 border-b border-slate-100 pb-4 sm:grid-cols-2">
							<legend className="sr-only">Hồ sơ nhà cung cấp</legend>
							<div className="mb-1 flex items-center gap-3 sm:col-span-2">
								<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white"><Store className="h-5 w-5" /></span>
								<div><h3 className="text-sm font-black">Hồ sơ nhà cung cấp</h3><p className="text-xs text-slate-500">Thông tin chi tiết về dịch vụ của bạn</p></div>
							</div>
							<label className="text-xs font-semibold">Tên cửa hàng / nhà cung cấp <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><Store aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" maxLength={150} name="providerName" placeholder="Nhập tên cửa hàng hoặc nhà cung cấp..." required /></div>
							</label>
							<label className="text-xs font-semibold">Danh mục hoạt động <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><LayoutGrid aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><select className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" defaultValue="" disabled={isLoadingCategories} name="categoryId" required>
									<option value="">{isLoadingCategories ? "Đang tải danh mục..." : "Chọn danh mục"}</option>
									{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
								</select></div>
							</label>
							<label className="text-xs font-semibold sm:col-span-2">Địa chỉ hoạt động
								<div className="relative mt-1.5"><MapPin aria-hidden="true" className="pointer-events-none absolute left-2.5 top-3 h-4 w-4 text-slate-400" /><input className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" maxLength={250} name="address" placeholder="Nhập địa chỉ hoạt động..." /></div>
							</label>
							<label className="text-xs font-semibold sm:col-span-2">Giới thiệu
								<div className="relative mt-1.5"><FileText aria-hidden="true" className="pointer-events-none absolute left-2.5 top-3 h-4 w-4 text-slate-400" /><textarea className="min-h-16 w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" maxLength={2000} name="providerDescription" placeholder="Giới thiệu về bạn và dịch vụ của bạn..." /></div>
							</label>
						</fieldset>

						<fieldset className="grid gap-x-4 gap-y-3 sm:grid-cols-3">
							<legend className="sr-only">Dịch vụ đầu tiên</legend>
							<div className="mb-1 flex items-center gap-3 sm:col-span-3">
								<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white"><BriefcaseBusiness className="h-5 w-5" /></span>
								<div><h3 className="text-sm font-black">Dịch vụ đầu tiên</h3><p className="text-xs text-slate-500">Thông tin dịch vụ chính bạn cung cấp</p></div>
							</div>
							<label className="text-xs font-semibold">Tên dịch vụ <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><BriefcaseBusiness aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" maxLength={150} name="serviceName" placeholder="Nhập tên dịch vụ..." required /></div>
							</label>
							<label className="text-xs font-semibold">Giá tham khảo (đồng) <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><DollarSign aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" max={100000000} min={0} name="servicePrice" placeholder="Nhập giá tham khảo..." required step={1000} type="number" /></div>
							</label>
							<label className="text-xs font-semibold">Thời lượng (phút) <span className="text-red-500">*</span>
								<div className="relative mt-1.5"><Clock3 aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-12 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" max={1440} min={1} name="durationMinutes" placeholder="Nhập thời lượng..." required type="number" defaultValue={60} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">phút</span></div>
							</label>
							<label className="text-xs font-semibold sm:col-span-3">Mô tả dịch vụ
								<div className="relative mt-1.5"><FileText aria-hidden="true" className="pointer-events-none absolute left-2.5 top-3 h-4 w-4 text-slate-400" /><textarea className="min-h-16 w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" maxLength={2000} name="serviceDescription" placeholder="Mô tả chi tiết về dịch vụ..." /></div>
							</label>
						</fieldset>

						{error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
						<button className="min-h-11 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60" disabled={isSubmitting || isLoadingCategories || categories.length === 0} type="submit">{isSubmitting ? "Đang gửi hồ sơ..." : "Gửi hồ sơ nhà cung cấp"}</button>
					</form>
				)}

				<p className="mt-6 text-center text-sm text-slate-500">Đã có tài khoản nhà cung cấp? <Link className="font-bold text-blue-600" to="/login">Đăng nhập</Link></p>
			</section>
			<ul className="mx-auto mt-4 grid w-full max-w-3xl grid-cols-1 divide-y divide-blue-200 rounded-xl bg-blue-50 px-4 py-1 text-blue-700 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rounded-full sm:py-2">
				<li className="flex items-center justify-center gap-2 py-2 text-xs"><ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" /><span>Thông tin được bảo mật</span></li>
				<li className="flex items-center justify-center gap-2 py-2 text-xs"><CircleCheck aria-hidden="true" className="h-4 w-4 shrink-0" /><span>Xét duyệt nhanh chóng</span></li>
				<li className="flex items-center justify-center gap-2 py-2 text-xs"><Heart aria-hidden="true" className="h-4 w-4 shrink-0 fill-current" /><span>Đồng hành cùng LocalHub</span></li>
			</ul>
		</div>
	);
}
