import { useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, BookmarkMinus, Clock, ExternalLink, Plus, RotateCcw, Users } from "lucide-react";
import type { BootstrapResponse } from "@madplan/domain";
import { DishImage } from "@/components/ui/DishImage";
import { useRoute } from "@/hooks/use-route";
import { inspirationImageSrc } from "@/lib/images";
import { plural } from "@/lib/library";
import { routePath } from "@/lib/route";
import { RecipeSections } from "./RecipeSections";
import { useInspirationActions } from "./use-inspiration-actions";

const SAVED = { name: "retter", tab: "gemt" } as const;
const pill = "flex h-9 items-center gap-1.5 rounded-full bg-raised px-3.5 text-sm text-ink-2";
const action =
  "flex h-12 items-center justify-center gap-2 rounded-full border border-line px-5 text-[15px] font-semibold text-ink no-underline hover:bg-raised disabled:opacity-60";

/** The recipe of a dish saved for later. */
export function SavedRecipeDetail({ id, data }: { id: string; data: BootstrapResponse }) {
  const { navigate } = useRoute();
  const { adding, toggleSave, add, retryRecipe } = useInspirationActions(data.savedInspirations);
  const [retrying, setRetrying] = useState(false);
  const saved = data.savedInspirations.find((recipe) => recipe.id === id);

  if (!saved) {
    return (
      <div className="rounded-3xl bg-surface p-10 text-center">
        <p className="mb-4 text-[15px] text-ink-2">Retten er ikke gemt (længere).</p>
        <Link to={routePath(SAVED)} className="text-accent">Tilbage til gemte</Link>
      </div>
    );
  }

  const fetched = saved.fetched;
  const recipe = fetched?.ok ? fetched.recipe : undefined;
  const imageUrl = inspirationImageSrc(saved) ?? recipe?.imageUrl;

  const remove = (): void => {
    toggleSave(saved);
    navigate(SAVED);
  };
  const retry = (): void => {
    setRetrying(true);
    void retryRecipe(saved.id).finally(() => setRetrying(false));
  };

  return (
    <article className="flex flex-col gap-6">
      <Link to={routePath(SAVED)} className="flex h-11 w-fit items-center gap-2 text-[15px] text-ink-2 no-underline hover:text-ink">
        <ArrowLeft size={18} aria-hidden="true" />
        Gemte retter
      </Link>

      <header className="overflow-hidden rounded-4xl bg-surface md:grid md:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <DishImage
          dish={{ name: saved.name, category: saved.cuisine, ...(imageUrl ? { imageUrl } : {}) }}
          width={520}
          height={300}
          eager
          decorative
          className="h-[220px] w-full md:h-[300px]"
        />
        <div className="flex flex-col gap-3 p-5 md:p-7">
          <h1 className="font-display text-[30px] font-bold leading-tight md:text-[40px]">{saved.name}</h1>
          <div className="flex flex-wrap gap-2">
            <span className={pill}>{saved.cuisine === "International" ? saved.sourceName : saved.cuisine}</span>
            <span className={pill}>
              <Clock size={15} aria-hidden="true" />
              {recipe?.prepMinutes ?? saved.prepMinutes} min
            </span>
            {recipe?.servings ? (
              <span className={pill}>
                <Users size={15} aria-hidden="true" />
                {plural(recipe.servings, "portion", "portioner")}
              </span>
            ) : null}
          </div>
          {saved.description ? <p className="m-0 line-clamp-2 text-[15px] leading-relaxed text-ink-2">{saved.description}</p> : null}
          <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
            <button type="button" disabled={adding === saved.id} onClick={() => add(saved)} className="flex h-12 items-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold text-on-accent disabled:opacity-60">
              <Plus size={18} aria-hidden="true" />
              Tilføj til retter
            </button>
            <button type="button" onClick={remove} className={action}>
              <BookmarkMinus size={17} aria-hidden="true" />
              Fjern fra gemte
            </button>
          </div>
        </div>
      </header>

      {recipe ? (
        <>
          {fetched?.ok && fetched.how === "read" ? (
            <p role="note" className="m-0 rounded-2xl bg-offer-soft p-3 text-[15px] text-offer">
              AI har læst opskriften fra siden. Tjek mængderne mod originalen.
            </p>
          ) : null}
          <RecipeSections dish={{ ...recipe, sourceUrl: recipe.sourceUrl ?? saved.sourceUrl }} />
        </>
      ) : (
        <section className="flex flex-col items-start gap-4 rounded-3xl bg-surface p-6" aria-busy={!fetched || retrying}>
          <p role={fetched && !retrying ? "alert" : "status"} className="m-0 text-[15px] text-ink-2">
            {!fetched || retrying ? "Henter opskriften…" : fetched.ok ? null : fetched.message}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {fetched ? (
              <button type="button" disabled={retrying} onClick={retry} className={action}>
                <RotateCcw size={17} aria-hidden="true" />
                Prøv igen
              </button>
            ) : null}
            <a href={saved.sourceUrl} target="_blank" rel="noreferrer noopener" className={action}>
              <ExternalLink size={17} aria-hidden="true" />
              Åbn originalen
            </a>
          </div>
        </section>
      )}
    </article>
  );
}
