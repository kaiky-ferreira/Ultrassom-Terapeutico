import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";

import "./index.css";
import App from "./app/App";
import PreferencesProvider from "./features/accessibility/PreferencesProvider";
import AuthProvider from "./features/auth/AuthProvider";
import ToastProvider from "./features/feedback/ToastProvider";
import FavoritesProvider from "./features/favorites/FavoritesProvider";
import HighlightsProvider from "./features/highlights/HighlightsProvider";

// Ordem importa: favoritos e destaques dependem de login e de avisos (toast).
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <PreferencesProvider>
        <ToastProvider>
          <AuthProvider>
            <FavoritesProvider>
              <HighlightsProvider>
                <App />
              </HighlightsProvider>
            </FavoritesProvider>
          </AuthProvider>
        </ToastProvider>
      </PreferencesProvider>
    </BrowserRouter>
  </StrictMode>
);
