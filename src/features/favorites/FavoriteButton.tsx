import { Link, useLocation } from "react-router";
import { useAuth } from "../auth/useAuth";
import { useFavorites } from "./useFavorites";

type FavoriteButtonProps = {
  topicId: string;
  title: string;
  /** "icon" é só o coração; "labeled" inclui o texto ao lado. */
  variant?: "icon" | "labeled";
  className?: string;
};

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
    </svg>
  );
}

export default function FavoriteButton({
  topicId,
  title,
  variant = "icon",
  className = "",
}: FavoriteButtonProps) {
  const { user } = useAuth();
  const { isFavorite, toggle, busyId, loading } = useFavorites();
  const location = useLocation();

  const base =
    variant === "labeled"
      ? "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition"
      : "inline-flex h-10 w-10 items-center justify-center rounded-full transition";

  // Visitantes são convidados a entrar para poder favoritar.
  if (!user) {
    return (
      <Link
        to="/entrar"
        state={{ from: location }}
        title="Entre para salvar nos favoritos"
        aria-label={`Entre na sua conta para favoritar ${title}`}
        className={`${base} ${
          variant === "labeled"
            ? "border-slate-300 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700"
            : "text-slate-500 hover:bg-rose-50 hover:text-rose-700"
        } ${className}`}
      >
        <HeartIcon filled={false} />
        {variant === "labeled" && <span>Favoritar</span>}
      </Link>
    );
  }

  const favorite = isFavorite(topicId);

  return (
    <button
      type="button"
      onClick={() => void toggle(topicId)}
      disabled={busyId !== null || loading}
      aria-pressed={favorite}
      aria-label={
        favorite
          ? `Remover ${title} dos favoritos`
          : `Adicionar ${title} aos favoritos`
      }
      title={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      className={`${base} disabled:opacity-50 ${
        variant === "labeled"
          ? favorite
            ? "border-rose-300 bg-rose-50 text-rose-700"
            : "border-slate-300 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700"
          : favorite
            ? "text-rose-600 hover:bg-rose-50"
            : "text-slate-500 hover:bg-rose-50 hover:text-rose-700"
      } ${className}`}
    >
      <HeartIcon filled={favorite} />
      {variant === "labeled" && (
        <span>{favorite ? "Favoritado" : "Favoritar"}</span>
      )}
    </button>
  );
}
