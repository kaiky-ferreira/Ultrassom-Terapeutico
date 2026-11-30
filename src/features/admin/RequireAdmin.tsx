import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../auth/useAuth";

/** Rota só para profissionais: os demais vão para o login de profissionais. */
export default function RequireAdmin() {
  const { isAdmin } = useAuth();
  const location = useLocation();

  if (!isAdmin) {
    return <Navigate to="/profissional/entrar" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
