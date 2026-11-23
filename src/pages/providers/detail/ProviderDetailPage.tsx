import { ArrowLeft, BriefcaseBusiness, MapPin, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getPublicProvider, type PublicProviderDetail } from "../../../api/services/providers";

export default function ProviderDetailPage() {
	const { providerId } = useParams();
	const [provider, setProvider] = useState<PublicProviderDetail | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState("");

	useEffect(() => {
		let isMounted = true;
		if (!providerId) {
			setIsLoading(false);
			return;
		}
		setIsLoading(true);
		setLoadError("");
		void getPublicProvider(providerId)
			.then((row) => {
				if (isMounted) setProvider(row);
			})
			.catch((error: unknown) => {
				if (isMounted) setLoadError(error instanceof Error ? error.message : "Không thể tải nhà cung cấp.");
			})
			.finally(() => {
				if (isMounted) setIsLoading(false);
			});
		return () => { isMounted = false; };
	}, [providerId]);

	if (isLoading) return <p className="mx-auto max-w-xl px-4 py-20 text-center text-sm text-slate-500">Đang tải hồ sơ nhà cung cấp...</p>;
	if (loadError || !provider) return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-2xl font-black text-slate-950">Không tìm thấy nhà cung cấp</h1><p className="mt-2 text-sm text-red-600">{loadError}</p><Link className="mt-5 inline-block font-bold text-blue-600" to="/providers">Quay lại danh sách</Link></div>;

	return (
		<div className="min-h-[calc(100vh-136px)] bg-slate-50 px-4 py-6 sm:px-8 sm:py-8">
			<div className="mx-auto max-w-5xl">
				<Link className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-blue-600" to="/providers"><ArrowLeft className="h-4 w-4" /> Danh sách nhà cung cấp</Link>
				<section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
					<div className="flex items-center gap-2 text-sm font-bold text-blue-600"><ShieldCheck className="h-4 w-4" /> Nhà cung cấp đã xác minh</div>
					<h1 className="mt-2 text-2xl font-black text-slate-950">{provider.name}</h1>
					<p className="mt-1 text-sm text-slate-500">{provider.category}</p>
					<p className="mt-4 flex items-center gap-1.5 text-sm text-slate-600"><MapPin className="h-4 w-4 text-blue-600" />{provider.address || "Chưa cập nhật địa chỉ"}</p>
					{provider.description && <p className="mt-4 text-sm leading-6 text-slate-600">{provider.description}</p>}
				</section>
				<section className="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
					<h2 className="text-lg font-black text-slate-900">Dịch vụ đang hoạt động</h2>
					{provider.services.length === 0 ? <p className="mt-3 text-sm text-slate-500">Nhà cung cấp chưa có dịch vụ đang hoạt động.</p> : (
						<div className="mt-3 grid gap-3 sm:grid-cols-2">
							{provider.services.map((service) => <article className="rounded-lg border border-slate-200 p-4" key={service.id}>
								<div className="flex items-start gap-3"><BriefcaseBusiness className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" /><div><h3 className="font-bold">{service.name}</h3><p className="mt-1 text-xs text-slate-500">{new Intl.NumberFormat("vi-VN").format(service.price)}đ · {service.durationMinutes} phút</p></div></div>
								{service.description && <p className="mt-3 text-sm text-slate-600">{service.description}</p>}
								<Link className="mt-4 inline-flex min-h-9 items-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white" to={`/bookings/new?serviceId=${encodeURIComponent(service.id)}`}>Đặt lịch</Link>
							</article>)}
						</div>
					)}
				</section>
			</div>
		</div>
	);
}
