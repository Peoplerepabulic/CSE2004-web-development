import { PLANTS } from "./plants";
import { getGardenReview, getMonthSuggestions, MONTHS } from "./model";
import type { GardenPlan, SpeciesId } from "./types";
import { Icon } from "./icons";

interface GardenReviewProps {
  plan: GardenPlan;
  month: number;
  onMonth: (month: number) => void;
  onChoose: (species: SpeciesId) => void;
  onInspect: (id: string) => void;
}

export default function GardenReview({
  plan,
  month,
  onMonth,
  onChoose,
  onInspect,
}: GardenReviewProps) {
  const review = getGardenReview(plan);
  const planted = PLANTS.filter((species) =>
    plan.plants.some((p) => p.species === species.id),
  );
  const flowering = planted.filter((species) => species.bloom.includes(month));
  const structure = planted.filter(
    (species) =>
      species.seasonalInterest?.includes(month) &&
      !species.bloom.includes(month),
  );
  const suggestions = getMonthSuggestions(plan, month);
  const possible = PLANTS.filter((species) => species.bloom.includes(month));
  const winter = [12, 1, 2].includes(month);
  const nextGap = review.coverage.find(
    (entry) =>
      !entry.count && getMonthSuggestions(plan, entry.month).length > 0,
  );

  return (
    <section
      className="garden-review season-panel"
      aria-labelledby="season-title"
    >
      <div className="season-heading">
        <div>
          <span className="eyebrow">A YEAR IN YOUR PATCH</span>
          <h2 id="season-title">Make room for the seasons.</h2>
        </div>
        <span className="coverage-total">
          <strong>
            {review.coveredMonths.length}
            <small>/12</small>
          </strong>{" "}
          months in flower
        </span>
      </div>
      <p className="review-aim">
        Your aim: at least one flowering month in spring, summer and autumn,
        with no light or soil conflicts. Winter can rest.
      </p>
      <ul className="season-checklist" aria-label="Planning aim">
        {review.seasons.map((season) => (
          <li key={season.name} className={season.covered ? "is-met" : ""}>
            <Icon name={season.covered ? "check" : "minus"} size={15} />
            {season.name}
            <span className="sr-only">
              {season.covered ? ": flowering represented" : ": no flowers yet"}
            </span>
          </li>
        ))}
        <li
          className={
            !review.conflicts.length && plan.plants.length ? "is-met" : ""
          }
        >
          <Icon
            name={
              !review.conflicts.length && plan.plants.length ? "check" : "minus"
            }
            size={15}
          />
          Site fit
          <span className="sr-only">
            :{" "}
            {plan.plants.length
              ? `${review.conflicts.length} condition conflicts`
              : "add a plant first"}
          </span>
        </li>
      </ul>
      <div
        className="month-strip annual-months"
        role="group"
        aria-label="Preview a month"
      >
        {review.coverage.map((entry) => {
          const blooms = planted.filter((species) =>
            species.bloom.includes(entry.month),
          );
          return (
            <button
              key={entry.month}
              onClick={() => onMonth(entry.month)}
              aria-pressed={month === entry.month}
              aria-label={`${MONTHS[entry.month - 1]}: ${blooms.length ? `${blooms.length} species in flower` : "no flowers in this plan"}`}
              className={`${month === entry.month ? "selected" : ""} ${blooms.length ? "has-bloom" : "bloom-gap"}`}
            >
              <span>{MONTHS[entry.month - 1].slice(0, 3)}</span>
              <span className="bloom-marks" aria-hidden="true">
                {blooms.length ? (
                  blooms.map((species) => (
                    <i
                      key={species.id}
                      style={{ backgroundColor: species.color }}
                    />
                  ))
                ) : (
                  <span className="gap-dash">—</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <p className="timeline-key">
        Colored marks: flowers <span aria-hidden="true">·</span> Dash: no
        flowers in this plan
      </p>
      <div className="month-reading" aria-live="polite" aria-atomic="true">
        <h3>{MONTHS[month - 1]} in your patch</h3>
        {flowering.length ? (
          <p>
            {flowering.map((species) => species.name).join(", ")}{" "}
            {flowering.length === 1 ? "is" : "are"} in the typical flowering
            window.
          </p>
        ) : (
          <p>
            {!plan.plants.length
              ? "Your calendar is waiting for its first plant."
              : winter
                ? "A resting month. No flowers are counted in this plan."
                : "A flowering gap in this plan."}
          </p>
        )}
        {structure.length > 0 && (
          <p className="structure-note">
            {structure.map((species) => species.name).join(", ")}: seed heads
            and seasonal structure, counted separately from flowers.
          </p>
        )}
        {flowering.some((species) => species.bloomNote) && (
          <p className="structure-note">
            {flowering
              .filter((species) => species.bloomNote)
              .map((species) => species.bloomNote)
              .join(" ")}
          </p>
        )}
      </div>
      {!flowering.length && (
        <div className="gap-suggestions">
          {suggestions.length ? (
            <>
              <p>Fits your light and soil, and adds flowers here:</p>
              <div>
                {suggestions.map((species) => (
                  <button
                    key={species.id}
                    className="button small"
                    onClick={() => onChoose(species.id)}
                  >
                    <Icon name="plus" size={15} /> Choose {species.name}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p>
              {!possible.length
                ? "This collection has no documented flowering window for this month. An honest gap is part of the plan."
                : "No additional plant in this collection fits both this month and your selected conditions. Review your site and plant choices below."}
            </p>
          )}
        </div>
      )}
      {nextGap && month !== nextGap.month && (
        <button
          className="text-button next-gap"
          onClick={() => onMonth(nextGap.month)}
        >
          Explore the {MONTHS[nextGap.month - 1]} gap
        </button>
      )}
      <div
        className={`condition-review ${review.conflicts.length ? "needs-review" : ""}`}
      >
        <h3>
          {review.conflicts.length} condition{" "}
          {review.conflicts.length === 1 ? "conflict" : "conflicts"}
        </h3>
        {!review.conflicts.length ? (
          <p>
            {plan.plants.length
              ? "Your plant choices match the selected light and soil moisture."
              : "Choose a plant to begin checking site fit."}
          </p>
        ) : (
          <>
            <p>
              Match these settings to your real site, or replace a plant. Each
              species and condition is counted once.
            </p>
            <ul className="conflict-list">
              {review.conflicts.map((conflict) => (
                <li key={`${conflict.species}-${conflict.condition}`}>
                  <p>{conflict.reason}</p>
                  <div>
                    <button
                      className="text-button"
                      onClick={() => onInspect(conflict.plantIds[0])}
                    >
                      Review plant{" "}
                      <span className="sr-only">
                        {conflict.species}, {conflict.condition}
                      </span>
                    </button>
                    <span>
                      {conflict.plantIds.length}{" "}
                      {conflict.plantIds.length === 1 ? "group" : "groups"}{" "}
                      affected
                    </span>
                    <a
                      href={conflict.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      MBG source <Icon name="external" size={13} />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <p
        className={`review-result ${review.goalMet ? "is-met" : ""}`}
        role="status"
      >
        {review.goalMet
          ? "Your three-season aim is met. Keep shaping it, or save this version."
          : "Save any time. Keep exploring to meet your three-season aim."}
      </p>
      <p className="season-footnote">
        <Icon name="info" size={14} />
        Typical months from Missouri Botanical Garden, not a flowering forecast.
        This is a design checklist, not an ecological score.
      </p>
    </section>
  );
}
