import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./useAuth";


export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <p role="status" className="py-24 text-center text-slate-600">
        Verificando sua sessão...
      </p>
    );
  }

  if (!user) {
    return <Navigate to="/entrar" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
