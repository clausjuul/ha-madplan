import { Bookmark, BookOpen, BookmarkMinus, Clock, ExternalLink, Plus } from "lucide-react";
import { Link } from "react-router";
import type { InspirationRecipe } from "@madplan/domain";
import { DishImage } from "@/components/ui/DishImage";
import { inspirationImageSrc } from "@/lib/images";

type Props = {
  recipe: InspirationRecipe;
  saved: boolean;
  isNew?: boolean;
  /** Replaces the cuisine label, e.g. the weekday in a weekly plan. */
  badge?: string;
  busy?: boolean;
  /** Where the saved recipe can be read. */
  recipeHref?: string;
  /** One line about the recipe, e.g. that it is being fetched. */
  note?: string;
  onToggleSave: () => void;
  onAdd: () => void;
};

/** Big photo card for one inspiration. */
export function InspirationCard({ recipe, saved, isNew, badge, busy, recipeHref, note, onToggleSave, onAdd }: Props) {
  const imageUrl = inspirationImageSrc(recipe);
  return (
    <article className="flex flex-col overflow-hidden rounded-4xl bg-surface">
      <div className="relative">
        <DishImage
          dish={{ name: recipe.name, category: recipe.cuisine, ...(imageUrl ? { imageUrl } : {}) }}
          width={520}
          height={300}
          decorative
          className="aspect-[16/10] w-full"
        />
        <div className="absolute left-3 top-3 flex gap-2">
          <span className="rounded-full bg-ground/75 px-3 py-1.5 text-[13px] font-medium text-ink backdrop-blur">{badge ?? recipe.cuisine}</span>
          {isNew ? <span className="rounded-full bg-new px-3 py-1.5 text-[13px] font-bold text-on-new">Ny</span> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="font-display m-0 text-xl font-bold leading-tight">
          {recipeHref ? (
            <Link to={recipeHref} className="text-ink no-underline hover:underline">
              {recipe.name}
            </Link>
          ) : (
            recipe.name
          )}
        </h3>
        <p className="m-0 flex items-center gap-1.5 text-sm text-muted">
          <Clock size={14} aria-hidden="true" />
          {recipe.prepMinutes} min
          {recipe.tags.length > 0 ? ` · ${recipe.tags.slice(0, 3).join(", ")}` : ""}
        </p>
        <p className="m-0 line-clamp-3 text-[15px] leading-relaxed text-ink-2">{recipe.description}</p>
        {note ? <p className="m-0 text-sm text-muted">{note}</p> : null}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          {recipeHref ? (
            <Link
              to={recipeHref}
              aria-label={`Se opskrift på ${recipe.name}`}
              className="flex h-11 items-center gap-1.5 rounded-full bg-accent px-4 text-[15px] font-semibold text-on-accent no-underline"
            >
              <BookOpen size={17} aria-hidden="true" />
              Se opskrift
            </Link>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={onAdd}
            className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold disabled:opacity-60 ${
              recipeHref ? "border border-line text-ink hover:bg-raised" : "bg-accent text-on-accent"
            }`}
          >
            <Plus size={17} aria-hidden="true" />
            Tilføj til retter
          </button>
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={saved ? `Fjern ${recipe.name} fra gemte` : undefined}
            title={saved ? "Fjern fra gemte" : undefined}
            className={`flex h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold ${
              saved ? "border-line text-ink-2 hover:border-danger hover:text-danger" : "border-line text-ink hover:bg-raised"
            }`}
          >
            {saved ? <BookmarkMinus size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}
            {saved ? "Fjern" : "Gem til senere"}
          </button>
          <a
            href={recipe.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Åbn kilde for ${recipe.name}`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-raised hover:text-ink"
          >
            <ExternalLink size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
