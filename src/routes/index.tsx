import { createBrowserRouter } from "react-router";
import MainLayout from "../components/layout/MainLayout";
import HomePage from "../pages/home/HomePage";
import LoginPage from "../pages/auth/login/LoginPage";
import RegisterPage from "../pages/auth/register/RegisterPage";
import ProviderRegisterPage from "../pages/auth/register/ProviderRegisterPage";
import ServiceDetailPage from "../pages/services/detail/ServiceDetailPage";
import ServicesPage from "../pages/services/list/ServicesPage";
import BookingPage from "../pages/bookings/new/BookingPage";
import BookingsPage from "../pages/bookings/list/BookingsPage";
import ProviderBookingsPage from "../pages/provider/bookings/ProviderBookingsPage";
import ProvidersPage from "../pages/providers/ProvidersPage";
import ProviderDetailPage from "../pages/providers/detail/ProviderDetailPage";
import OffersPage from "../pages/offers/OffersPage";
import BlogPage from "../pages/blog/BlogPage";
import SupportPage from "../pages/support/SupportPage";
import ProfilePage from "../pages/profile/ProfilePage";
import EditProfilePage from "../pages/profile/EditProfilePage";
import AboutPage from "../pages/about/AboutPage";
import PrivateRoute from "./PrivateRoute";
import AdminRoute from "./AdminRoute";
import AdminProvidersPage from "../pages/admin/AdminProvidersPage";

export const router = createBrowserRouter([
	{
		element: <MainLayout />,
		children: [
			{ path: "/", element: <HomePage /> },
			{ path: "/login", element: <LoginPage /> },
			{ path: "/register", element: <RegisterPage /> },
			{ path: "/register/provider", element: <ProviderRegisterPage /> },
			{ path: "/services", element: <ServicesPage /> },
			{ path: "/services/:serviceId", element: <ServiceDetailPage /> },
			{ path: "/providers", element: <ProvidersPage /> },
			{ path: "/providers/:providerId", element: <ProviderDetailPage /> },
			{ path: "/offers", element: <OffersPage /> },
			{ path: "/blog", element: <BlogPage /> },
			{ path: "/support", element: <SupportPage /> },
			{ path: "/profile", element: <ProfilePage /> },
			{ path: "/about", element: <AboutPage /> },
			{
				element: <PrivateRoute />,
				children: [
					{ path: "/bookings/new", element: <BookingPage /> },
					{ path: "/bookings", element: <BookingsPage /> },
					{ path: "/provider/bookings", element: <ProviderBookingsPage /> },
					{ path: "/profile/edit", element: <EditProfilePage /> },
					{
						element: <AdminRoute />,
						children: [{ path: "/admin/providers", element: <AdminProvidersPage /> }],
					},
				],
			},
		],
	},
]);
