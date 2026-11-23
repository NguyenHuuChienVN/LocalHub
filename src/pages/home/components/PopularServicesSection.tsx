import { useEffect, useState } from "react";
import { getPublicServices } from "../../../api/services/providers";
import type { Service } from "../../../features/services/types";
import ServiceCard from "../../../features/services/components/ServiceCard";
import { Link } from "react-router";

export default function PopularServicesSection() {
	const [services, setServices] = useState<Service[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	useEffect(() => {
		let isMounted = true;
		void getPublicServices()
			.then((rows) => {
				if (!isMounted) return;
				setServices(rows.slice(0, 8).map((row) => ({
					id: row.id,
					name: row.name,
					provider: row.provider,
					category: row.category,
					price: row.price,
					distance: 0,
					rating: row.rating ?? 0,
					reviewCount: row.reviewCount ?? 0,
					image: "/bg-dichvu.jpg",
					description: row.description ?? undefined,
				})));
			})
			.finally(() => {
				if (isMounted) setIsLoading(false);
			});
		return () => { isMounted = false; };
	}, []);
	return (
		<section className="mt-9 max-sm:mt-6">
			<div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black">Dịch vụ phổ biến</h2><Link className="text-sm font-bold text-blue-600" to="/services">Xem tất cả</Link></div>
			{isLoading ? <p className="rounded-xl bg-white px-6 py-10 text-center text-sm text-slate-500">Đang tải dịch vụ...</p> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{services.map((service) => <ServiceCard key={service.id} service={service} />)}</div>}
		</section>
	);
}