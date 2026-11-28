import { BadgePercent, CalendarDays, Check, ClipboardPaste, Clock3, Copy, Info, Search, Tag } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

const offers = [
	{ title: "Giảm 30K", scope: "Tất cả dịch vụ", condition: "Đơn từ 200.000đ", expires: "Hết hạn 30/10", code: "LOCAL30" },
	{ title: "Vệ sinh giảm 20%", scope: "Tổng vệ sinh, giặt sofa", condition: "Mọi giá trị đơn", expires: "Hết hạn 15/10", code: "SACHNHA20" },
	{ title: "Miễn phí khảo sát", scope: "Sửa điện nước, điều hòa", condition: "Áp dụng lần đầu", expires: "Hết hạn 31/10", code: "KHAOSATO" },
	{ title: "Giảm 50K cho bạn bè", scope: "Mời bạn đặt lịch", condition: "Cả hai cùng nhận", expires: "Không thời hạn", code: "BANBE50" },
];

const steps = [
	{ icon: Search, title: "Chọn dịch vụ", desc: "Tìm dịch vụ và nhà cung cấp bạn cần." },
	{ icon: ClipboardPaste, title: "Dán mã", desc: "Nhập mã ưu đãi ở bước thanh toán." },
	{ icon: BadgePercent, title: "Nhận ưu đãi", desc: "Số tiền được trừ ngay vào đơn của bạn." },
];

export default function OffersPage() {
	const [copiedCode, setCopiedCode] = useState("");
	const [copyError, setCopyError] = useState("");

	async function copyCode(code: string) {
		setCopyError("");
		try {
			await navigator.clipboard.writeText(code);
		} catch {
			setCopyError("Không thể sao chép mã. Hãy chọn và sao chép mã thủ công.");
			setCopiedCode("");
			return;
		}
		setCopiedCode(code);
		window.setTimeout(() => setCopiedCode((current) => (current === code ? "" : current)), 1800);
	}

	return (
		<div className="mx-auto min-h-[calc(100vh-136px)] w-full max-w-[1440px] px-8 py-8 max-sm:px-4 max-sm:py-5">
			<section className="rounded-3xl border border-slate-200/80 bg-slate-50/80 p-6 shadow-sm sm:p-8">
				<div className="flex items-center justify-between gap-5 border-b border-slate-200 pb-5 max-sm:items-start">
					<div className="flex items-center gap-4">
						<div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 max-sm:h-12 max-sm:w-12"><Tag className="h-7 w-7 max-sm:h-5 max-sm:w-5" /></div>
						<div>
							<h1 className="text-3xl font-black tracking-tight text-slate-900 max-sm:text-2xl">Ưu đãi hấp dẫn</h1>
							<p className="mt-1 text-sm leading-6 text-slate-600">Tận hưởng nhiều ưu đãi đặc biệt từ các nhà cung cấp trên LocalHub</p>
						</div>
					</div>
					<Link className="shrink-0 rounded-full border border-blue-200 bg-white px-5 py-3 text-sm font-bold text-blue-600 transition hover:border-blue-300 hover:bg-blue-50 max-sm:px-3 max-sm:py-2 max-sm:text-xs" to="/services">Khám phá dịch vụ</Link>
				</div>

			<div className="mt-5 grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{offers.map((offer) => {
					const isCopied = copiedCode === offer.code;
					return (
						<article className="flex min-h-[232px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" key={offer.code}>
							<h2 className="text-xl font-black leading-snug text-slate-900">{offer.title}</h2>
							<p className="mt-1 text-sm text-slate-600">{offer.scope}</p>
							<div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-slate-600">
								<span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-2"><Clock3 className="h-4 w-4 text-slate-500" />{offer.condition}</span>
								<span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-2"><CalendarDays className="h-4 w-4 text-slate-500" />{offer.expires}</span>
							</div>
							<div className="mt-auto border-t border-dashed border-slate-200 pt-4">
								<div className="flex items-center justify-between gap-2">
									<strong className="text-sm tracking-wide text-slate-900">{offer.code}</strong>
									<button
										aria-live="polite"
										className="flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-100"
										onClick={() => copyCode(offer.code)}
										type="button"
									>
										{isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
										{isCopied ? "Đã sao chép" : "Sao chép"}
									</button>
								</div>
							</div>
						</article>
					);
				})}
			</div>
			</section>
			{copyError && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" role="alert">{copyError}</p>}
			{copiedCode && (
				<div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-5 py-4 text-slate-900 shadow-lg max-sm:bottom-4 max-sm:left-4 max-sm:right-4" role="status">
					<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><Check className="h-5 w-5" /></span>
					<div>
						<p className="text-sm font-bold">Đã sao chép!</p>
						<p className="mt-0.5 text-xs text-slate-600">Mã {copiedCode} đã được sao chép vào bộ nhớ tạm.</p>
					</div>
				</div>
			)}

			<section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm max-sm:p-5">
				<h2 className="text-lg font-black">Cách dùng mã</h2>
				<p className="mt-1 text-sm text-slate-500">Chỉ 3 bước là bạn đã có giá tốt hơn.</p>
				<ol className="mt-5 grid gap-4 sm:grid-cols-3">
					{steps.map((step, index) => (
						<li className="relative flex items-start gap-4 rounded-xl bg-slate-50 p-4" key={step.title}>
							<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white"><step.icon className="h-5 w-5" /></div>
							<div>
								<p className="text-xs font-bold uppercase tracking-wide text-blue-600">Bước {index + 1}</p>
								<h3 className="mt-0.5 text-base font-bold text-slate-900">{step.title}</h3>
								<p className="mt-1 text-sm leading-6 text-slate-500">{step.desc}</p>
							</div>
						</li>
					))}
				</ol>
				<p className="mt-5 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800"><Info className="h-4 w-4 shrink-0" />Mỗi đơn chỉ áp dụng một mã. Ưu đãi có thể thay đổi theo từng nhà cung cấp.</p>
			</section>
		</div>
	);
}