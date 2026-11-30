import { ExternalLink } from "lucide-react";
import type { Dish } from "@madplan/domain";

/** Ingredients and method side by side, with a link to the original recipe. */
export function RecipeSections({ dish }: { dish: Pick<Dish, "ingredients" | "instructions" | "sourceUrl"> }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className="rounded-3xl bg-surface p-6">
        <h2 className="font-display mb-3 text-xl font-bold">Ingredienser</h2>
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[15px] text-ink-2">
          {dish.ingredients.map((ingredient, index) => (
            <li key={`${ingredient}-${index}`} className="border-b border-hairline pb-2 last:border-0">
              {ingredient}
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-3xl bg-surface p-6">
        <h2 className="font-display mb-3 text-xl font-bold">Fremgangsmåde</h2>
        {dish.instructions && dish.instructions.length > 0 ? (
          <ol className="m-0 flex list-none flex-col gap-3 p-0 text-[15px] leading-relaxed text-ink-2">
            {dish.instructions.map((step, index) => (
              <li key={`${index}-${step}`} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised text-sm font-semibold text-accent">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 text-[15px] text-muted">Der er ikke skrevet en fremgangsmåde til denne ret endnu.</p>
        )}
        {dish.sourceUrl ? (
          <a href={dish.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-5 flex h-11 w-fit items-center gap-2 text-[15px] font-semibold text-accent no-underline">
            <ExternalLink size={16} aria-hidden="true" />
            Se original opskrift
          </a>
        ) : null}
      </section>
    </div>
  );
}
