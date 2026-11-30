import { articleCovers } from "./covers";

type ArticleCoverProps = {
  topicId: string;
  className?: string;
};

/** Ilustração para artigos que ainda não têm imagem própria. */
function GeneratedCover({ topicId }: { topicId: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-900"
    >
      {[1, 2, 3, 4].map((ring) => (
        <span
          key={ring}
          className="absolute rounded-full border border-white/20"
          style={{ width: `${ring * 28}%`, aspectRatio: "1 / 1" }}
        />
      ))}

      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="relative h-14 w-14 text-white"
      >
        {topicId === "seguranca" ? (
          <>
            <path d="M12 3 5 6v5c0 4.5 2.9 8.3 7 10 4.1-1.7 7-5.5 7-10V6l-7-3Z" />
            <path d="m9 12 2 2 4-4" />
          </>
        ) : (
          <>
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </>
        )}
      </svg>
    </div>
  );
}

export default function ArticleCover({
  topicId,
  className = "",
}: ArticleCoverProps) {
  const cover = articleCovers[topicId];

  return (
    <div className={`overflow-hidden bg-white ${className}`}>
      {cover ? (
        <img
          src={cover.src}
          alt={cover.alt}
          loading="lazy"
          className={`h-full w-full ${
            cover.fit === "cover"
              ? "object-cover transition duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
              : "bg-white object-contain p-3"
          }`}
        />
      ) : (
        <GeneratedCover topicId={topicId} />
      )}
    </div>
  );
}
