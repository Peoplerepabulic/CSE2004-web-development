import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import type { GardenPlan, SpeciesId, Sun, Moisture } from "./types";
import { PLANTS, getSpecies } from "./plants";
import {
  DEFAULT_PLAN,
  loadPlan,
  savePlan,
  clampPosition,
  getBloomCoverage,
  getMismatches,
  buildPlantingNotes,
  getGardenReview,
  MONTHS as FULL_MONTHS,
} from "./model";
import { fetchObservations } from "./observations";
import type { ObservationResult } from "./observations";
import { Icon, PlantArt } from "./icons";
import { WorkshopCrest, WorkshopMark, HangingHerbs } from "./WorkshopOrnaments";
import IntroOverlay from "./IntroOverlay";
import GardenReview from "./GardenReview";
const GardenScene = lazy(() => import("./GardenScene"));
type EntryStage = "intro" | "cottage" | "garden";
const MONTHS = FULL_MONTHS.map((month) => month.slice(0, 3));
const SLOTS = [
  [-1.35, -0.55],
  [-0.25, -0.75],
  [1, -0.6],
  [-0.85, 0.45],
  [0.4, 0.3],
  [1.4, 0.4],
  [-1.8, 0.2],
  [0.2, 1],
  [-0.3, -1.15],
  [1.7, -0.3],
  [-1.1, -1],
  [0.9, 0.9],
  [-0.5, 0.9],
  [1.85, 0.25],
  [0.7, -1],
  [-1.7, -0.6],
  [0, 0],
  [-1.5, 0.8],
];
function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  return reduced;
}
class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function EntryFailure({ onUnavailable }: { onUnavailable: () => void }) {
  useEffect(onUnavailable, [onUnavailable]);
  return null;
}
function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current;
    const previous = document.activeElement as HTMLElement;
    element?.showModal();
    return () => {
      element?.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? "wide" : ""}`}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="modal-title"
    >
      <div className="dialog-heading">
        <h2 id="modal-title">{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function FieldRecords({ species }: { species: SpeciesId }) {
  const plant = getSpecies(species);
  const [result, setResult] = useState<ObservationResult | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    fetchObservations(plant.scientificName, controller.signal)
      .then(setResult)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [plant.scientificName, retry]);
  return (
    <div className="records">
      <span className="eyebrow">REAL WORLD, REAL ROOTS</span>
      <h3>{plant.name} in Missouri</h3>
      <p>
        Public occurrence records from GBIF, including observations and
        collected specimens. These are records, not a count of living plants.
      </p>
      {!result && !error && (
        <p role="status" className="loading-line">
          Looking through the field records…
        </p>
      )}
      {error && (
        <div className="api-error" role="alert">
          <p>{error}</p>
          <p>Your garden is still here and ready to edit.</p>
          <button
            className="button small"
            onClick={() => setRetry((n) => n + 1)}
          >
            Try again
          </button>
        </div>
      )}
      {result && (
        <>
          <p className="record-count">
            {result.total.toLocaleString()} matching records{" "}
            <span>· showing {result.records.length}</span>
          </p>
          {!result.records.length ? (
            <p>
              No matching records were returned for this search. That does not
              mean the plant is absent.
            </p>
          ) : (
            <ul className="record-list">
              {result.records.map((r) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noreferrer">
                    <span>
                      <strong>{r.locality}</strong>
                      <small>
                        {r.date} · {r.publisher}
                      </small>
                    </span>
                    <Icon name="external" size={16} />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="fine-print">
            Retrieved {new Date(result.fetchedAt).toLocaleString("en-US")}.
            Records are a sample of this search, not ordered as the newest
            sightings.
          </p>
        </>
      )}
      <a
        className="text-link"
        href="https://www.gbif.org/"
        target="_blank"
        rel="noreferrer"
      >
        Explore GBIF <Icon name="external" size={14} />
      </a>
    </div>
  );
}
function MiniPlan({ plan }: { plan: GardenPlan }) {
  const review = getGardenReview(plan);
  return (
    <>
      <div
        className="mini-plan"
        aria-label={`${plan.plants.length} planting groups`}
      >
        {plan.plants.map((p) => (
          <PlantArt
            key={p.id}
            species={p.species}
            style={{ left: `${45 + p.x * 14}%`, top: `${15 + p.z * 12}%` }}
          />
        ))}
      </div>
      <p className="compare-meta">
        {plan.plants.length} planting groups ·{" "}
        {new Set(plan.plants.map((p) => p.species)).size} species
      </p>
      <div className="mini-coverage">
        {getBloomCoverage(plan).map((m, i) => (
          <span key={m.month} className={m.count ? "covered" : ""}>
            {MONTHS[i]}
          </span>
        ))}
      </div>
      <p className="review-summary">{review.summary}</p>
      {!plan.plants.length && <p>No plants added yet.</p>}
    </>
  );
}
export default function App() {
  const [initial] = useState(() => loadPlan());
  const [history, setHistory] = useState<{
    past: GardenPlan[];
    present: GardenPlan;
    future: GardenPlan[];
  }>({
    past: [],
    present: initial ?? structuredClone(DEFAULT_PLAN),
    future: [],
  });
  const plan = history.present;
  const [saved, setSaved] = useState<GardenPlan | null>(initial);
  const [selectedId, setSelectedId] = useState<string | null>(
    plan.plants[0]?.id ?? null,
  );
  const [activeSpecies, setActiveSpecies] = useState<SpeciesId | null>(null);
  const [mode, setMode] = useState<"plant" | "view">("view");
  const [month, setMonth] = useState(7);
  const [resetKey, setResetKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(!document.hidden);
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<EntryStage>(() =>
    reduced ? "garden" : "intro",
  );
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const [cottageReady, setCottageReady] = useState(false);
  const [introElapsed, setIntroElapsed] = useState(false);
  const [skipRequested, setSkipRequested] = useState(false);
  const [introLeaving, setIntroLeaving] = useState(false);
  const [opening, setOpening] = useState(false);
  const openingRef = useRef(false);
  const [settling, setSettling] = useState(false);
  const arrivalBounds = useRef<DOMRect | null>(null);
  const canvasShellRef = useRef<HTMLDivElement>(null);
  const focusGarden = useRef(false);
  const focusWorkspace = useRef(false);
  const enterButtonRef = useRef<HTMLButtonElement>(null);
  const gardenHeadingRef = useRef<HTMLHeadingElement>(null);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<
    "notes" | "records" | "compare" | "export" | null
  >(null);
  const [exporting, setExporting] = useState(false);
  const sceneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arriveAtGarden = useCallback((message = "", settle = false) => {
    if (stageRef.current === "garden") return;
    stageRef.current = "garden";
    focusGarden.current = true;
    arrivalBounds.current = settle
      ? (canvasShellRef.current?.getBoundingClientRect() ?? null)
      : null;
    setSettling(settle);
    setStage("garden");
    if (message) setNotice(message);
  }, []);
  const handleCottageReady = useCallback(() => {
    if (stageRef.current !== "garden") setCottageReady(true);
  }, []);
  const handleCottageUnavailable = useCallback(() => {
    arriveAtGarden(
      "The cottage preview couldn't load. Your garden is ready to use.",
    );
  }, [arriveAtGarden]);
  const skipIntro = useCallback(() => {
    setSkipRequested(true);
    setIntroElapsed(true);
  }, []);
  const finishIntro = useCallback(() => {
    setStage((current) => (current === "intro" ? "cottage" : current));
  }, []);
  const enterGarden = useCallback(() => {
    if (stageRef.current !== "cottage" || openingRef.current) return;
    openingRef.current = true;
    setOpening(true);
  }, []);
  useEffect(() => {
    if (reduced || paused) arriveAtGarden();
  }, [reduced, paused, arriveAtGarden]);
  useEffect(() => {
    if (stage !== "intro") return;
    const timer = window.setTimeout(() => setIntroElapsed(true), 3500);
    return () => window.clearTimeout(timer);
  }, [stage]);
  useEffect(() => {
    if (stage === "intro" && introElapsed && cottageReady)
      setIntroLeaving(true);
  }, [stage, introElapsed, cottageReady]);
  useEffect(() => {
    if (stage !== "intro" || cottageReady) return;
    const timer = window.setTimeout(() => {
      arriveAtGarden(
        "The cottage is taking a little longer. You can begin in your garden.",
      );
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [stage, cottageReady, arriveAtGarden]);
  const finishJourney = useCallback(() => {
    if (stageRef.current === "cottage" && openingRef.current)
      arriveAtGarden("", true);
  }, [arriveAtGarden]);
  useEffect(() => {
    if (stage === "garden") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [stage]);
  useLayoutEffect(() => {
    if (!settling || stage !== "garden") return;
    const element = canvasShellRef.current;
    const from = arrivalBounds.current;
    arrivalBounds.current = null;
    if (!element || !from || reduced || paused || !element.animate) {
      setSettling(false);
      return;
    }
    const to = element.getBoundingClientRect();
    // Let the continuous 3D view settle into the editor. On a narrow screen,
    // keep the garden in view before measuring its destination.
    if (
      window.innerWidth <= 900 ||
      to.top < 24 ||
      to.bottom > window.innerHeight - 24
    ) {
      element.scrollIntoView({ block: "center", behavior: "instant" });
      focusWorkspace.current = true;
    }
    const destination = element.getBoundingClientRect();
    const animation = element.animate(
      [
        {
          transform: `translate(${from.left - destination.left}px, ${from.top - destination.top}px) scale(${from.width / destination.width}, ${from.height / destination.height})`,
        },
        { transform: "none" },
      ],
      { duration: 800, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    const finish = () => setSettling(false);
    animation.addEventListener("finish", finish, { once: true });
    return () => {
      animation.removeEventListener("finish", finish);
      animation.cancel();
    };
  }, [stage, settling, reduced, paused]);
  useEffect(() => {
    if (stage === "cottage")
      enterButtonRef.current?.focus({ preventScroll: true });
    if (stage === "garden" && focusGarden.current) {
      focusGarden.current = false;
      const target = focusWorkspace.current
        ? canvasShellRef.current
        : gardenHeadingRef.current;
      focusWorkspace.current = false;
      target?.focus({ preventScroll: true });
    }
  }, [stage]);
  useEffect(() => {
    if (selectedId && !plan.plants.some((p) => p.id === selectedId)) {
      setSelectedId(plan.plants[0]?.id ?? null);
    }
  }, [plan.plants, selectedId]);
  const selected = plan.plants.find((p) => p.id === selectedId);
  const species = getSpecies(
    activeSpecies ?? selected?.species ?? "coneflower",
  );
  const review = getGardenReview(plan);
  const mismatch = getMismatches(plan).find((m) => m.id === selected?.id);
  const dirty = JSON.stringify(plan) !== JSON.stringify(saved);
  const commit = useCallback(
    (change: (p: GardenPlan) => GardenPlan) =>
      setHistory((h) => {
        const next = change(h.present);
        return JSON.stringify(next) === JSON.stringify(h.present)
          ? h
          : {
              past: [...h.past, h.present].slice(-40),
              present: next,
              future: [],
            };
      }),
    [],
  );
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 5500);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    const change = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  useEffect(() => {
    // The same Canvas changes from a fixed entry scene to the garden frame.
    // Observe the current bounds so either view pauses when it is offscreen.
    setVisible(true);
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.05 },
    );
    const element =
      stage === "garden" ? sceneRef.current : canvasShellRef.current;
    if (element) observer.observe(element);
    return () => observer.disconnect();
  }, [stage]);
  function undo() {
    setHistory((h) =>
      h.past.length
        ? {
            past: h.past.slice(0, -1),
            present: h.past.at(-1)!,
            future: [h.present, ...h.future],
          }
        : h,
    );
    setActiveSpecies(null);
    setNotice("Last change undone.");
  }
  function redo() {
    setHistory((h) =>
      h.future.length
        ? {
            past: [...h.past, h.present],
            present: h.future[0],
            future: h.future.slice(1),
          }
        : h,
    );
    setNotice("Change restored.");
  }
  function addPlant(id: SpeciesId, x?: number, z?: number) {
    if (plan.plants.length >= 18) {
      setNotice(
        "This small patch has room for 18 planting groups. Remove one to make space.",
      );
      return;
    }
    const slot =
      SLOTS.find(
        ([sx, sz]) =>
          !plan.plants.some((p) => Math.hypot(p.x - sx, p.z - sz) < 0.3),
      ) ?? SLOTS[plan.plants.length % SLOTS.length];
    const pos = clampPosition(x ?? slot[0], z ?? slot[1]);
    const uid = crypto.randomUUID();
    commit((p) => ({
      ...p,
      plants: [...p.plants, { id: uid, species: id, ...pos, rotation: 0 }],
    }));
    setSelectedId(uid);
    setActiveSpecies(null);
    setMode("plant");
    setNotice(
      `${getSpecies(id).name} planted. Drag it or use the position controls to make it at home.`,
    );
  }
  function chooseSpecies(id: SpeciesId) {
    setActiveSpecies(id);
    setMode("plant");
    setNotice(
      `Choose a spot in the soil for ${getSpecies(id).name}, or use Add to an open spot.`,
    );
  }
  function revealPlantingChoice(id: SpeciesId) {
    chooseSpecies(id);
    // The button exists after the state update; retain a clear keyboard route
    // from a gap recommendation to the existing placement action.
    requestAnimationFrame(() => {
      const action = document.getElementById("add-open-spot");
      action?.scrollIntoView({ block: "center", behavior: "instant" });
      action?.focus({ preventScroll: true });
    });
  }
  function inspectConflict(id: string) {
    setSelectedId(id);
    setActiveSpecies(null);
    requestAnimationFrame(() => {
      const detail = document.getElementById("detail-title");
      detail?.scrollIntoView({ block: "start", behavior: "instant" });
      detail?.focus({ preventScroll: true });
    });
  }
  function movePlant(id: string, x: number, z: number) {
    const pos = clampPosition(x, z);
    commit((p) => ({
      ...p,
      plants: p.plants.map((item) =>
        item.id === id ? { ...item, ...pos } : item,
      ),
    }));
  }
  function removePlant() {
    if (!selected) return;
    const name = getSpecies(selected.species).name;
    commit((p) => ({
      ...p,
      plants: p.plants.filter((item) => item.id !== selected.id),
    }));
    setSelectedId(plan.plants.find((p) => p.id !== selected.id)?.id ?? null);
    setNotice(`${name} removed. You can undo this change.`);
  }
  function save() {
    if (!plan.name.trim()) {
      setNotice("Give your patch a name before saving.");
      return;
    }
    if (savePlan(plan)) {
      setSaved(structuredClone(plan));
      setNotice(`Your patch is saved in this browser. ${review.summary}.`);
    } else
      setNotice(
        "Browser storage is unavailable. Your patch still works; download a planting card to keep it.",
      );
  }
  function download(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function exportCard() {
    setExporting(true);
    try {
      const source = canvasRef.current;
      if (!source)
        throw new Error(
          "The 3D view is unavailable. You can still download your plant list.",
        );
      await document.fonts.ready;
      const image = new Image();
      image.src = source.toDataURL("image/png");
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1400;
      canvas.height = 1200;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#101b21";
      ctx.fillRect(0, 0, 1400, 1200);
      ctx.strokeStyle = "#8e7954";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(22, 22, 1356, 1156);
      ctx.fillStyle = "#eee5cc";
      ctx.font = '42px "IM Fell English"';
      ctx.fillText("A Small Patch", 60, 75);
      ctx.font = '20px "DM Sans"';
      ctx.fillText(plan.name, 60, 115);
      ctx.fillText(
        `${FULL_MONTHS[month - 1]} · ${plan.sun === "full" ? "Full sun" : "Part sun"} · ${plan.moisture} soil · Missouri`,
        60,
        148,
      );
      const ratio = Math.min(1280 / image.width, 590 / image.height);
      ctx.drawImage(
        image,
        700 - (image.width * ratio) / 2,
        170,
        image.width * ratio,
        image.height * ratio,
      );
      ctx.strokeStyle = "#8e7954";
      ctx.beginPath();
      ctx.moveTo(60, 785);
      ctx.lineTo(1340, 785);
      ctx.stroke();
      ctx.font = '28px "IM Fell English"';
      ctx.fillText("Your planting notes", 60, 830);
      ctx.font = '18px "DM Sans"';
      ctx.fillText(review.summary, 60, 864);
      const plantedSpecies = PLANTS.filter((s) =>
        plan.plants.some((p) => p.species === s.id),
      );
      plantedSpecies.forEach((s, i) => {
        const count = plan.plants.filter((p) => p.species === s.id).length;
        const x = 60 + (i % 2) * 640;
        const y = 910 + Math.floor(i / 2) * 62;
        ctx.font = '18px "DM Sans"';
        ctx.fillText(`${count} × ${s.name}`, x, y);
        ctx.font = 'italic 18px "IM Fell English"';
        ctx.fillText(s.scientificName, x, y + 25);
      });
      if (!plantedSpecies.length) ctx.fillText("No plants added yet.", 60, 910);
      ctx.fillStyle = "#b3bfad";
      ctx.font = '16px "DM Sans"';
      ctx.fillText(
        "Illustrative planting groups, not a scale plan. Confirm mature spread and site suitability.",
        60,
        1125,
      );
      ctx.fillText(
        "Plant guidance: Missouri Botanical Garden · Occurrence records: GBIF · A Small Patch garden study",
        60,
        1158,
      );
      const blob = await new Promise<Blob | null>((r) =>
        canvas.toBlob(r, "image/png"),
      );
      if (!blob)
        throw new Error(
          "The card could not be created. Please download the plant list instead.",
        );
      download(blob, "a-small-patch.png");
      setNotice("Your planting card is ready.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not create the card. Try the plant list instead.",
      );
    } finally {
      setExporting(false);
    }
  }
  const fallback = (
    <div className="scene-fallback">
      <MiniPlan plan={plan} />
      <p>
        The 3D view is unavailable on this device. Plant selection, position
        controls, seasons and saving still work.
      </p>
    </div>
  );
  return (
    <>
      {stage !== "garden" && (
        <main
          className={`entry-shell${opening ? " is-travelling" : ""}`}
          aria-label="Enter A Small Patch"
        >
          <div
            className="entry-controls"
            inert={stage === "intro"}
            aria-hidden={stage === "intro"}
          >
            <header className="cottage-welcome">
              <p className="eyebrow">A LITTLE LIGHT IN THE HEDGEROW</p>
              <h1>A Small Patch</h1>
              <p>A quiet place to begin something wild.</p>
            </header>
            <div className="cottage-actions">
              <button
                ref={enterButtonRef}
                className="button primary"
                onClick={enterGarden}
                aria-disabled={opening}
              >
                {opening ? "Entering the garden…" : "Enter the garden"}
              </button>
              <button
                className="entry-motion-button"
                onClick={() => setPaused(true)}
              >
                Enter without animation
              </button>
              <p className="fine-print" role={opening ? "status" : undefined}>
                {opening
                  ? "Through the doorway, into your little patch."
                  : "Six native plants. A little room to grow."}
              </p>
            </div>
          </div>
          {stage === "intro" && (
            <IntroOverlay
              ready={cottageReady}
              leaving={introLeaving}
              waiting={skipRequested && !cottageReady}
              onSkip={skipIntro}
              onExited={finishIntro}
            />
          )}
        </main>
      )}
      <div
        className={`garden-experience${stage !== "garden" ? " is-behind-entry" : ""}${settling ? " is-settling" : ""}`}
        aria-hidden={stage !== "garden" ? true : undefined}
      >
        <a className="skip-link" href="#studio">
          Skip to garden studio
        </a>
        <header className="site-header">
          <a className="brand" href="#studio" aria-label="A Small Patch home">
            <span className="brand-sprig">
              <WorkshopMark />
            </span>
            <span>
              A Small Patch<small>MAKE ROOM FOR SOMETHING WILD</small>
            </span>
          </a>
          <nav aria-label="Main navigation">
            <a className="nav-current" href="#studio">
              The garden
            </a>
            <button onClick={() => setModal("notes")}>Field notes</button>
          </nav>
          <div className="header-save">
            <span className="save-state">
              {saved
                ? dirty
                  ? "A little change to save"
                  : "Saved in this browser"
                : "Yours to grow & keep"}
            </span>
            <button className="button primary" onClick={save}>
              <Icon name="save" size={17} />
              Save my patch
            </button>
          </div>
        </header>
        <main id="studio">
          <section className="intro" aria-labelledby="garden-title">
            <div>
              <p className="eyebrow">A SMALL GARDEN. A WORLD OF POSSIBILITY.</p>
              <h1 id="garden-title" ref={gardenHeadingRef} tabIndex={-1}>
                Grow a little <em>wonder.</em>
              </h1>
              <p>
                Choose a native plant. Find its place. Watch the seasons unfold.
              </p>
            </div>
            <div className="edition">
              <span className="edition-flower">
                <WorkshopCrest />
              </span>
              <div>
                THE MISSOURI COLLECTION
                <small>Six native plants, from bloom to seed</small>
              </div>
            </div>
          </section>
          <div className="studio-grid">
            <aside className="plant-library" aria-labelledby="library-title">
              <div className="panel-title">
                <h2 id="library-title">Plant library</h2>
                <Icon name="leaf" size={18} />
              </div>
              <p className="panel-intro">A few good roots to start with.</p>
              <div className="plant-cards">
                {PLANTS.map((p) => (
                  <button
                    key={p.id}
                    className={`plant-card ${activeSpecies === p.id ? "active" : ""}`}
                    aria-pressed={activeSpecies === p.id}
                    aria-label={`Choose ${p.name} to plant`}
                    onClick={() => revealPlantingChoice(p.id)}
                    style={{ "--plant-color": p.color } as CSSProperties}
                  >
                    <PlantArt species={p.id} />
                    <span className="plant-card-copy">
                      <strong>{p.name}</strong>
                      <small>{p.scientificName}</small>
                      <span className="plant-season">
                        {p.bloom.map((m) => MONTHS[m - 1]).join(" · ")}
                        {p.id === "bluestem" ? " onset" : " bloom"}
                      </span>
                      <span className="packet-blooms" aria-hidden="true">
                        {FULL_MONTHS.map((name, i) => (
                          <i
                            key={name}
                            className={
                              p.bloom.includes(i + 1) ? "is-bloom" : ""
                            }
                          />
                        ))}
                      </span>
                      <span className="packet-height">
                        <svg
                          width="13"
                          height="18"
                          viewBox="0 0 13 18"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M6.5 2v14M3 2h7M3 16h7M4 6h5M4 10h5"
                            stroke="currentColor"
                          />
                        </svg>
                        {p.height}
                      </span>
                    </span>
                    <span className="add-circle">
                      <Icon
                        name={activeSpecies === p.id ? "check" : "plus"}
                        size={18}
                      />
                    </span>
                  </button>
                ))}
              </div>
              <div className="library-note">
                <div className="workshop-herbs">
                  <HangingHerbs />
                </div>
                <p>
                  Little choices,
                  <br />
                  <em>lasting seasons.</em>
                </p>
                <span>
                  Start with a small patch. Leave a little room to grow.
                </span>
              </div>
              <button
                className="text-button collection-link"
                onClick={() => setModal("notes")}
              >
                About this collection <Icon name="info" size={15} />
              </button>
            </aside>
            <section className="garden-workspace" aria-labelledby="patch-title">
              <div className="garden-top">
                <div className="patch-label">
                  <span className="eyebrow">YOUR LIVING CANVAS</span>
                  <input
                    id="patch-title"
                    className="patch-name"
                    aria-label="Name your patch"
                    value={plan.name}
                    maxLength={48}
                    onChange={(e) =>
                      commit((p) => ({ ...p, name: e.target.value }))
                    }
                  />
                </div>
                <div className="conditions">
                  <label>
                    <Icon name="sun" size={17} />
                    <span className="sr-only">Sun exposure</span>
                    <select
                      value={plan.sun}
                      onChange={(e) =>
                        commit((p) => ({ ...p, sun: e.target.value as Sun }))
                      }
                    >
                      <option value="full">Full sun</option>
                      <option value="part">Part sun</option>
                    </select>
                  </label>
                  <label>
                    <Icon name="drop" size={17} />
                    <span className="sr-only">Soil moisture</span>
                    <select
                      value={plan.moisture}
                      onChange={(e) =>
                        commit((p) => ({
                          ...p,
                          moisture: e.target.value as Moisture,
                        }))
                      }
                    >
                      <option value="dry">Dry soil</option>
                      <option value="medium">Medium soil</option>
                      <option value="moist">Moist soil</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="scene-frame" ref={sceneRef}>
                <div className="scene-top-tools">
                  <div
                    className="mode-switch"
                    role="group"
                    aria-label="Garden interaction"
                  >
                    <button
                      aria-pressed={mode === "view"}
                      onClick={() => {
                        setMode("view");
                        setActiveSpecies(null);
                      }}
                    >
                      <Icon name="rotate" size={16} />
                      Look around
                    </button>
                    <button
                      aria-pressed={mode === "plant"}
                      onClick={() => setMode("plant")}
                    >
                      <Icon name="move" size={16} />
                      Arrange
                    </button>
                  </div>
                  <div className="scene-history">
                    <button
                      className="icon-button"
                      aria-label="Undo last change"
                      disabled={!history.past.length}
                      onClick={undo}
                    >
                      <Icon name="undo" size={17} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Redo change"
                      disabled={!history.future.length}
                      onClick={redo}
                    >
                      <Icon name="redo" size={17} />
                    </button>
                  </div>
                </div>
                <div
                  className={`scene-canvas${stage !== "garden" ? " is-entry-canvas" : ""}`}
                  ref={canvasShellRef}
                  tabIndex={-1}
                  role="group"
                  aria-label="Three-dimensional garden preview"
                >
                  <SceneBoundary
                    fallback={
                      stage === "garden" ? (
                        fallback
                      ) : (
                        <EntryFailure
                          onUnavailable={handleCottageUnavailable}
                        />
                      )
                    }
                  >
                    <Suspense
                      fallback={
                        <div className="scene-loading">
                          <Icon name="leaf" size={34} />
                          <span>Making a little room for nature…</span>
                        </div>
                      }
                    >
                      <GardenScene
                        entryStage={stage}
                        entryOpening={opening}
                        onEntryReady={handleCottageReady}
                        onEntryComplete={finishJourney}
                        onEntryUnavailable={handleCottageUnavailable}
                        onEnter={enterGarden}
                        plants={plan.plants}
                        month={month}
                        selectedId={selectedId}
                        activeSpecies={activeSpecies}
                        mode={mode}
                        motion={!paused && !reduced && visible && pageVisible}
                        resetKey={resetKey}
                        onSelect={(id) => {
                          setSelectedId(id);
                          setActiveSpecies(null);
                        }}
                        onPlace={(x, z) => {
                          if (activeSpecies) addPlant(activeSpecies, x, z);
                        }}
                        onMove={movePlant}
                        onCanvasReady={(canvas) => {
                          canvasRef.current = canvas;
                        }}
                      />
                    </Suspense>
                  </SceneBoundary>
                </div>
                {activeSpecies && (
                  <div className="planting-prompt">
                    <span>
                      Choose a place for <strong>{species.name}</strong>
                    </span>
                    <button
                      id="add-open-spot"
                      className="button small primary"
                      onClick={() => addPlant(activeSpecies)}
                    >
                      Add to an open spot
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => setActiveSpecies(null)}
                      aria-label="Cancel planting"
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </div>
                )}
                {!plan.plants.length && !activeSpecies && (
                  <div className="empty-garden">
                    <h3>A little room for possibility.</h3>
                    <p>
                      Choose your first native plant from the plant library.
                    </p>
                  </div>
                )}
                <div className="scene-bottom-tools">
                  <span className="scene-caption">
                    <span className="three-badge">3D</span>
                    {mode === "view"
                      ? "Drag gently to explore your garden"
                      : "Drag a plant to find its place"}
                  </span>
                  <div>
                    <button
                      className="icon-button"
                      aria-label="Reset garden view"
                      onClick={() => setResetKey((n) => n + 1)}
                    >
                      <Icon name="rotate" size={17} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={
                        paused ? "Resume garden breeze" : "Pause garden breeze"
                      }
                      aria-pressed={paused || reduced}
                      onClick={() => setPaused((p) => !p)}
                      disabled={reduced}
                    >
                      <Icon
                        name={paused || reduced ? "play" : "pause"}
                        size={17}
                      />
                    </button>
                  </div>
                </div>
              </div>
              <GardenReview
                plan={plan}
                month={month}
                onMonth={setMonth}
                onChoose={revealPlantingChoice}
                onInspect={inspectConflict}
              />
              <div className="workspace-footer">
                <span>
                  {plan.plants.length} planting groups{" "}
                  <span className="divider">/</span>{" "}
                  {new Set(plan.plants.map((p) => p.species)).size} species
                </span>
                <button
                  className="text-button"
                  onClick={() => setModal("compare")}
                >
                  <Icon name="compare" size={16} />
                  Compare with saved patch
                </button>
              </div>
            </section>
            <aside className="plant-detail" aria-labelledby="detail-title">
              <div className="panel-title">
                <h2 id="detail-title" tabIndex={-1}>
                  {activeSpecies
                    ? "Meet your next plant"
                    : selected
                      ? "In your patch"
                      : "Plant portrait"}
                </h2>
                <Icon name="leaf" size={18} />
              </div>
              <div className="detail-illustration">
                <PlantArt species={species.id} />
                <span className="botanical-caption">NATIVE TO MISSOURI</span>
              </div>
              <h3>{species.name}</h3>
              <p className="latin-name">{species.scientificName}</p>
              <p className="plant-description">{species.description}</p>
              <dl className="plant-facts">
                <div>
                  <dt>In flower</dt>
                  <dd>
                    {species.bloom.map((m) => MONTHS[m - 1]).join(" · ")}
                    {species.id === "bluestem" ? " onset" : ""}
                  </dd>
                </div>
                <div>
                  <dt>Mature height</dt>
                  <dd>{species.height}</dd>
                </div>
                <div>
                  <dt>Mature spread</dt>
                  <dd>{species.spacing.replace(" mature spread", "")}</dd>
                </div>
              </dl>
              {species.bloomNote && (
                <p className="record-helper bloom-source-note">
                  {species.bloomNote}
                </p>
              )}
              {mismatch && !activeSpecies && (
                <div className="condition-warning" role="status">
                  <p>{mismatch.reasons.join(" ")}</p>
                  <a href={species.sourceUrl} target="_blank" rel="noreferrer">
                    Missouri Botanical Garden source
                  </a>
                </div>
              )}
              {selected && !activeSpecies && (
                <details className="position-details">
                  <summary>
                    Adjust this planting <Icon name="move" size={14} />
                  </summary>
                  <label>
                    Left / right
                    <input
                      type="range"
                      min="-2.2"
                      max="2.2"
                      step="0.1"
                      value={selected.x}
                      onChange={(e) =>
                        movePlant(
                          selected.id,
                          Number(e.target.value),
                          selected.z,
                        )
                      }
                    />
                  </label>
                  <label>
                    Front / back
                    <input
                      type="range"
                      min="-1.35"
                      max="1.35"
                      step="0.1"
                      value={selected.z}
                      onChange={(e) =>
                        movePlant(
                          selected.id,
                          selected.x,
                          Number(e.target.value),
                        )
                      }
                    />
                  </label>
                  <button
                    className="text-button"
                    onClick={() =>
                      commit((p) => ({
                        ...p,
                        plants: p.plants.map((item) =>
                          item.id === selected.id
                            ? {
                                ...item,
                                rotation:
                                  (item.rotation + Math.PI / 6) % (Math.PI * 2),
                              }
                            : item,
                        ),
                      }))
                    }
                  >
                    <Icon name="rotate" size={14} />
                    Turn plant
                  </button>
                  <button className="text-button remove" onClick={removePlant}>
                    <Icon name="trash" size={14} />
                    Remove plant
                  </button>
                </details>
              )}
              <button
                className="records-button"
                onClick={() => setModal("records")}
              >
                <span>
                  <Icon name="book" size={18} />
                  Seen in the wild
                </span>
                <Icon name="chevron" size={15} />
              </button>
              <p className="record-helper">
                Explore real Missouri records from GBIF.
              </p>
              <a
                className="botanical-source"
                href={species.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                Plant care & source <Icon name="external" size={13} />
              </a>
            </aside>
          </div>
          <section className="take-away" aria-label="Keep your garden">
            <div className="take-away-copy">
              <span className="small-seal">
                <Icon name="leaf" size={25} />
              </span>
              <div>
                <h2>A little garden, all your own.</h2>
                <p>
                  Keep a picture of your patch and a list of what you planted.
                </p>
                <p className="review-summary">{review.summary}</p>
                {saved && (
                  <p className="saved-summary">
                    Last saved: {getGardenReview(saved).summary}.
                  </p>
                )}
              </div>
            </div>
            <button
              className="button primary"
              onClick={() => setModal("export")}
            >
              <Icon name="download" size={18} />
              Download planting card
            </button>
          </section>
          <details className="planted-list">
            <summary>
              All plants in your patch <span>{plan.plants.length}</span>
            </summary>
            <div>
              {plan.plants.map((p, i) => (
                <button
                  key={p.id}
                  className={selectedId === p.id ? "selected" : ""}
                  aria-label={`Select ${getSpecies(p.species).name} planting ${i + 1}`}
                  onClick={() => {
                    setSelectedId(p.id);
                    setActiveSpecies(null);
                  }}
                >
                  <span
                    style={{ backgroundColor: getSpecies(p.species).color }}
                  />
                  {getSpecies(p.species).name}
                  <small>Planting {i + 1}</small>
                </button>
              ))}
            </div>
          </details>
        </main>
        <footer className="site-footer">
          <span>
            A Small Patch <em>·</em> Made for a slower kind of growing.
          </span>
          <span>
            Illustrative garden · Not to scale{" "}
            <button className="text-button" onClick={() => setModal("notes")}>
              Sources & field notes
            </button>
          </span>
        </footer>
        <div
          className={`toast ${notice ? "visible" : ""}`}
          role="status"
          aria-live="polite"
        >
          {notice && (
            <>
              <Icon name="leaf" size={18} />
              <span>{notice}</span>
              <button
                aria-label="Dismiss message"
                onClick={() => setNotice("")}
              >
                <Icon name="close" size={16} />
              </button>
            </>
          )}
        </div>
        {modal === "records" && (
          <Modal title="Out in the world" onClose={() => setModal(null)}>
            <FieldRecords species={species.id} />
          </Modal>
        )}
        {modal === "notes" && (
          <Modal title="A few field notes" onClose={() => setModal(null)}>
            <div className="field-notes">
              <p className="lead">Small beginnings. Thoughtful roots.</p>
              <p>
                This garden study brings together six Missouri native plants.
                Choose a plant, give it a place, then explore how a year might
                look.
              </p>
              <h3>How to make it yours</h3>
              <p>
                <strong>Look around:</strong> drag the garden to turn the
                camera. <strong>Arrange:</strong> select and drag a planting
                group, or use its position sliders. Pick a plant in the library,
                then click the soil or choose “Add to an open spot”. Undo is
                always nearby.
              </p>
              <h3>Beauty, with a little context</h3>
              <p>
                Planting groups and scenery are artistic interpretations, not a
                measured planting plan. Flowers represent typical bloom windows,
                not a prediction. Check mature spread, site conditions and local
                guidance before planting. The planning aim is to represent
                flowering in spring, summer and autumn with no light or moisture
                conflicts. Coverage counts typical months, not flower abundance.
                Each species and condition is counted once in conflicts. Winter
                seed heads add structure but do not count as flowers. The
                collection does not cover every month; the aim is a design
                checklist, not an ecological score.
              </p>
              <h3>Plant knowledge</h3>
              <ul>
                {PLANTS.map((p) => (
                  <li key={p.id}>
                    <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                      {p.name} · Missouri Botanical Garden
                    </a>
                    <p>{p.note}</p>
                  </li>
                ))}
              </ul>
              <h3>Real-world records</h3>
              <p>
                “Seen in the wild” requests public Missouri occurrence records
                from{" "}
                <a
                  href="https://www.gbif.org/"
                  target="_blank"
                  rel="noreferrer"
                >
                  GBIF
                </a>
                . Records include specimens and observations. Their number
                reflects recorded data, not population size or proof of
                suitability.
              </p>
              <h3>Yours, in this browser</h3>
              <p>
                Save stores your garden on this device. No account, email or
                location is needed. Clearing browser data removes it. GBIF
                receives a request for the selected species and Missouri, plus
                normal connection information. Your garden is not sent.
              </p>
              <h3>About this project</h3>
              <p>
                An independent student project, built with React and Three.js.
                Original procedural 3D plants and botanical interface drawings
                were developed with AI coding assistance. Plant information is
                linked to its sources. The garden is a growing design study, not
                a professional landscape plan.
              </p>
            </div>
          </Modal>
        )}
        {modal === "compare" && (
          <Modal
            title="A little before & after"
            wide
            onClose={() => setModal(null)}
          >
            {saved ? (
              <>
                <p>
                  Compare your current arrangement with the last version saved
                  in this browser.
                </p>
                <div className="compare-grid">
                  <article>
                    <span className="eyebrow">SAVED PATCH</span>
                    <h3>{saved.name}</h3>
                    <MiniPlan plan={saved} />
                    <button
                      className="button"
                      onClick={() => {
                        commit(() => structuredClone(saved));
                        setSelectedId(saved.plants[0]?.id ?? null);
                        setActiveSpecies(null);
                        setModal(null);
                        setNotice(
                          "Saved version restored. Undo returns to your previous arrangement.",
                        );
                      }}
                    >
                      Restore saved version
                    </button>
                  </article>
                  <article>
                    <span className="eyebrow">CURRENT PATCH</span>
                    <h3>{plan.name}</h3>
                    <MiniPlan plan={plan} />
                    <button
                      className="button primary"
                      onClick={() => {
                        save();
                        setModal(null);
                      }}
                    >
                      Save this version
                    </button>
                  </article>
                </div>
              </>
            ) : (
              <div className="empty-comparison">
                <Icon name="compare" size={38} />
                <h3>Give this version a little bookmark.</h3>
                <p>
                  Save your patch, make a change, then return to compare
                  arrangements and flower coverage.
                </p>
                <button
                  className="button primary"
                  onClick={() => {
                    save();
                    setModal(null);
                  }}
                >
                  Save my first version
                </button>
              </div>
            )}
          </Modal>
        )}
        {modal === "export" && (
          <Modal
            title="Take a little nature with you"
            onClose={() => setModal(null)}
          >
            <p>
              A planting card captures the current view and month. The text
              notes include plant care and source links.
            </p>
            <p className="review-summary">{review.summary}</p>
            <div className="export-options">
              <button
                className="button primary"
                disabled={exporting}
                onClick={exportCard}
              >
                <Icon name="download" size={18} />
                {exporting ? "Painting your card…" : "Download image card"}
              </button>
              <button
                className="button"
                onClick={() =>
                  download(
                    new Blob([buildPlantingNotes(plan)], {
                      type: "text/plain;charset=utf-8",
                    }),
                    "a-small-patch-notes.txt",
                  )
                }
              >
                <Icon name="book" size={18} />
                Download plant notes
              </button>
            </div>
            <p className="fine-print">
              Files are created on your device. The illustrated garden is not to
              scale.
            </p>
          </Modal>
        )}
      </div>
    </>
  );
}
