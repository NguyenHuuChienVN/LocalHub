import { Outlet, useLocation } from "react-router";
import Footer from "./Footer";
import Header from "./Header";

export default function MainLayout() {
	const { pathname } = useLocation();
	const isAuthPage = pathname === "/login" || pathname === "/register" || pathname === "/register/provider";

	return (
		<div className="min-h-screen bg-slate-50 text-slate-900">
			<Header showSecondaryNav={!isAuthPage} />
			<main className={isAuthPage ? "" : "pb-16 sm:pb-0"}><Outlet /></main>
			<Footer showMobileNav={!isAuthPage} />
		</div>
	);
}
