import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../auth/useAuth";


export default function RequireAdmin() {
  const { isAdmin } = useAuth();
  const location = useLocation();

  if (!isAdmin) {
    return <Navigate to="/profissional/entrar" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
