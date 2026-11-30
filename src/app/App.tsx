import { Route, Routes } from "react-router";
import SiteLayout from "../layouts/SiteLayout";
import ForgotPasswordPage from "../features/auth/ForgotPasswordPage";
import LoginPage from "../features/auth/LoginPage";
import RequireAuth from "../features/auth/RequireAuth";
import AdminInboxPage from "../features/admin/AdminInboxPage";
import AdminLoginPage from "../features/admin/AdminLoginPage";
import RequireAdmin from "../features/admin/RequireAdmin";
import ArticlePage from "../pages/ArticlePage";
import HomePage from "../pages/HomePage";
import LibraryPage from "../pages/LibraryPage";
import NotFoundPage from "../pages/NotFoundPage";
import ArticlesPage from "../pages/ArticlesPage";
import CalculatorPage from "../pages/CalculatorPage";
import AssistantPage from "../pages/AssistantPage";
import SafetyPage from "../pages/SafetyPage";
import ModesPage from "../pages/ModesPage";

/**
 * Mapa de rotas do site. Para criar uma nova página, adicione uma <Route>
 * dentro do SiteLayout (com cabeçalho/rodapé) ou fora dele (tela cheia).
 */
export default function App() {
  return (
    <Routes>
      {/* Páginas com cabeçalho e rodapé */}
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="artigos" element={<ArticlesPage />} />
        <Route path="artigos/:articleId" element={<ArticlePage />} />
        <Route path="calculadora" element={<CalculatorPage />} />
        <Route path="assistente" element={<AssistantPage />} />
        <Route path="seguranca" element={<SafetyPage />} />
        <Route path="modos" element={<ModesPage />} />

        {/* Páginas que exigem login */}
        <Route element={<RequireAuth />}>
          <Route path="minha-area" element={<LibraryPage />} />
        </Route>

        {/* Área dos profissionais (login validado pelo servidor) */}
        <Route element={<RequireAdmin />}>
          <Route path="profissional" element={<AdminInboxPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Telas de conta, em tela cheia */}
      <Route path="entrar" element={<LoginPage />} />
      <Route path="recuperar-senha" element={<ForgotPasswordPage />} />
      <Route path="profissional/entrar" element={<AdminLoginPage />} />
    </Routes>
  );
}
