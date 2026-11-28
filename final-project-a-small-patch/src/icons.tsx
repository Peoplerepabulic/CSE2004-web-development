import type { CSSProperties } from "react";
import type { SpeciesId } from "./types";
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    leaf: (
      <>
        <path d="M19 4C9 3 3 8 5 15c6 4 14-1 14-11Z" />
        <path d="m4 21 10-12" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    undo: (
      <>
        <path d="m9 5-5 5 5 5" />
        <path d="M4 10h10a6 6 0 0 1 0 12" />
      </>
    ),
    redo: (
      <>
        <path d="m15 5 5 5-5 5" />
        <path d="M20 10H10a6 6 0 0 0 0 12" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
      </>
    ),
    drop: <path d="M12 3c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12Z" />,
    save: (
      <>
        <path d="M6 3h12v19l-6-4-6 4Z" />
        <path d="M9 7h6" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />
      </>
    ),
    rotate: (
      <>
        <path d="M19 6a8 8 0 1 0 1 10M19 2v5h-5" />
      </>
    ),
    move: (
      <>
        <path d="M12 2v20M2 12h20m-13-7 3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3" />
      </>
    ),
    compare: (
      <>
        <rect x="3" y="5" width="7" height="14" rx="1" />
        <rect x="14" y="5" width="7" height="14" rx="1" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    pause: <path d="M8 5v14M16 5v14" />,
    play: <path d="m8 4 12 8-12 8Z" />,
    book: (
      <>
        <path d="M12 6C8 3 4 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-2-1-6-1-10 2v15" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7m0-7-10 10M10 4H4v16h16v-6" />
      </>
    ),
    trash: (
      <>
        <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6m0-10v1" />
      </>
    ),
    chevron: <path d="m8 4 8 8-8 8" />,
    spark: (
      <>
        <path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] ?? paths.leaf}
    </svg>
  );
}
export function PlantArt({
  species,
  className = "",
  style,
}: {
  species: SpeciesId;
  className?: string;
  style?: CSSProperties;
}) {
  const color =
    species === "coneflower"
      ? "#bd7696"
      : species === "bergamot"
        ? "#ae90bd"
        : "#e99944";
  return (
    <svg
      className={className}
      style={style}
      viewBox="0 0 130 150"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M62 145C66 106 58 88 67 47M62 111C39 91 31 73 28 60M64 99C91 82 97 60 99 43"
        stroke="#718048"
        strokeWidth="2.6"
      />
      {[
        { x: 65, y: 119, r: -48 },
        { x: 63, y: 96, r: 47 },
        { x: 42, y: 92, r: -58 },
        { x: 83, y: 80, r: 47 },
        { x: 64, y: 137, r: 48 },
      ].map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r})`}>
          <path
            d="M0 0C-18-7-18-25-14-32 2-27 4-12 0 0Z"
            fill={i % 2 ? "#99a776" : "#778b5b"}
          />
          <path d="M0 0-12-26" stroke="#60794c" strokeWidth=".8" />
        </g>
      ))}
      {[
        { x: 67, y: 45, s: 1 },
        { x: 28, y: 59, s: 0.7 },
        { x: 99, y: 42, s: 0.8 },
      ].map((p, k) => (
        <g key={k} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
          {species === "coneflower" ? (
            <>
              {Array.from({ length: 12 }, (_, i) => (
                <ellipse
                  key={i}
                  cx="0"
                  cy="17"
                  rx="4.5"
                  ry="16"
                  fill={i % 2 ? color : "#d6a1b2"}
                  transform={`rotate(${i * 30})`}
                  opacity=".96"
                />
              ))}
              <ellipse cy="-3" rx="11" ry="12" fill="#8b6039" />
              {Array.from({ length: 18 }, (_, i) => (
                <circle
                  key={i}
                  cx={Math.sin(i * 2.4) * 8}
                  cy={Math.cos(i * 2.4) * 8 - 3}
                  r="1.1"
                  fill="#ce9b52"
                />
              ))}
            </>
          ) : species === "bergamot" ? (
            <>
              {Array.from({ length: 22 }, (_, i) => (
                <path
                  key={i}
                  d={`M0 6Q${Math.sin(i) * 11} -10 ${Math.sin(i * 2.4) * 24} ${Math.cos(i * 2.4) * 15 - 12}`}
                  stroke={i % 2 ? color : "#c6afd4"}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ))}
              <ellipse cy="7" rx="12" ry="5" fill="#8b996b" />
            </>
          ) : (
            <>
              {Array.from({ length: 21 }, (_, i) => (
                <g
                  key={i}
                  transform={`translate(${Math.sin(i * 2.4) * Math.sqrt(i) * 5} ${Math.cos(i * 2.4) * Math.sqrt(i) * 4})`}
                >
                  {Array.from({ length: 5 }, (_, j) => (
                    <ellipse
                      key={j}
                      cx="0"
                      cy="3"
                      rx="2"
                      ry="3.5"
                      fill={i % 2 ? color : "#e5ac55"}
                      transform={`rotate(${j * 72})`}
                    />
                  ))}
                  <circle r="1.8" fill="#be642d" />
                </g>
              ))}
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
