import { Link } from "react-router";
import type { Topic } from "../../data/topics";
import FavoriteButton from "../favorites/FavoriteButton";
import ArticleCover from "./ArticleCover";
import {
  articlePath,
  getExcerpt,
  getReadingMinutes,
  getTopicNumber,
} from "./utils";

/** Cartão da listagem: capa, título e um pequeno trecho que leva ao artigo inteiro. */
export default function ArticleCard({ topic }: { topic: Topic }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <ArticleCover topicId={topic.id} className="aspect-[16/10]" />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
            <span className="mr-2 text-slate-400">
              {getTopicNumber(topic.id)}
            </span>
            {topic.label}
          </p>
          <FavoriteButton
            topicId={topic.id}
            title={topic.title}
            className="relative z-10 -mr-2 -mt-2"
          />
        </div>

        <h3 className="font-display text-xl font-semibold leading-snug text-slate-950">
          {/* O link cobre o cartão inteiro; o coração fica acima dele (z-10). */}
          <Link
            to={articlePath(topic.id)}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-offset-[-3px]"
          >
            {topic.title}
          </Link>
        </h3>

        <p className="reading-text-sm mt-3 line-clamp-3 text-slate-700">
          {getExcerpt(topic)}
        </p>

        <div className="mt-auto flex items-center justify-between pt-5 text-sm">
          <span className="text-slate-600">
            {getReadingMinutes(topic)} min de leitura
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-brand-800 transition group-hover:gap-2">
            Ler resumo
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </span>
        </div>
      </div>
    </article>
  );
}
