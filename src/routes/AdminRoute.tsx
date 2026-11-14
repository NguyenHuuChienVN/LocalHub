import { Navigate, Outlet } from "react-router";
import { getAuthUser } from "../features/auth/authStorage";

export default function AdminRoute() {
	return getAuthUser()?.role === "admin" ? <Outlet /> : <Navigate replace to="/" />;
}
