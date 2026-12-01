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
  if (
    species === "columbine" ||
    species === "aster" ||
    species === "bluestem"
  ) {
    return (
      <svg
        className={className}
        style={style}
        viewBox="0 0 130 150"
        fill="none"
        aria-hidden="true"
      >
        {species === "columbine" ? (
          <>
            <path
              d="M62 145C60 109 72 80 68 46Q66 20 53 30M65 90C35 73 25 49 33 40M65 77C93 66 104 40 99 34"
              stroke="#7b9068"
              strokeWidth="2.1"
            />
            {[
              { x: 60, y: 132, r: -48, s: 1.1 },
              { x: 64, y: 115, r: 60, s: 1 },
              { x: 60, y: 98, r: -53, s: 0.9 },
              { x: 72, y: 78, r: 64, s: 0.74 },
            ].map((leaf, index) => (
              <g
                key={index}
                transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r}) scale(${leaf.s})`}
              >
                <path
                  d="M0 0 0-13M0-12-12-23M0-12 12-23M0-12 0-29"
                  stroke="#718d6f"
                  strokeWidth="1.1"
                />
                {[-1, 0, 1].map((lobe) => (
                  <g
                    key={lobe}
                    transform={`translate(${lobe * 11} ${lobe ? -20 : -28}) rotate(${lobe * 40})`}
                  >
                    <path
                      d="M0 8C-12 9-15 1-10-4-15-10-8-17-3-13 0-21 9-17 8-10 16-12 18-2 10 1 12 8 5 13 0 8Z"
                      fill={index % 2 ? "#82a38a" : "#6e967a"}
                    />
                    <path
                      d="M0 8 0-11M0 0-8-6M0 0 8-5"
                      stroke="#517c60"
                      strokeWidth=".6"
                    />
                  </g>
                ))}
              </g>
            ))}
            {[
              { x: 53, y: 39, s: 1.02, r: 9 },
              { x: 32, y: 49, s: 0.78, r: -18 },
              { x: 99, y: 42, s: 0.86, r: 15 },
            ].map((flower, index) => (
              <g
                key={index}
                transform={`translate(${flower.x} ${flower.y}) rotate(${flower.r}) scale(${flower.s})`}
              >
                <path
                  d="M-10 6C-15-2-14-17-8-22L-4 4M-3 5C-6-5-5-22 0-27L3 5M5 5C7-9 13-21 14-17L12 8"
                  stroke="#c15c4c"
                  strokeWidth="4.1"
                  strokeLinecap="round"
                />
                <path
                  d="M0-3C-8-3-13 2-18 12L-7 10 0 17 7 10 18 12C12 1 8-3 0-3Z"
                  fill="#cf6852"
                />
                <path
                  d="M-10 8Q-11 19-7 24L-1 18 4 24 11 20 9 8Z"
                  fill="#edbd67"
                />
                <path
                  d="M-6 18-6 31M-2 18 0 33M4 18 6 30"
                  stroke="#d8ae55"
                  strokeWidth="1"
                />
                <path
                  d="M-7 31h3M-1 33h3M5 30h3"
                  stroke="#e9ca7f"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </>
        ) : species === "aster" ? (
          <>
            <path
              d="M60 145 65 43M62 120 31 76 24 55M63 106 99 70 105 45M64 84 43 58 43 28M65 67 82 44 85 22"
              stroke="#758961"
              strokeWidth="2.3"
            />
            {[
              { x: 61, y: 135, r: -40 },
              { x: 64, y: 116, r: 48 },
              { x: 49, y: 107, r: -61 },
              { x: 65, y: 98, r: -34 },
              { x: 81, y: 89, r: 56 },
              { x: 42, y: 89, r: 35 },
              { x: 64, y: 77, r: 43 },
            ].map((leaf, index) => (
              <g
                key={index}
                transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r})`}
              >
                <path
                  d="M0 0C-9-8-9-22-4-30 3-22 5-8 0 0Z"
                  fill={index % 2 ? "#8fa078" : "#728b60"}
                />
                <path d="M0 0-3-24" stroke="#5e7a54" strokeWidth=".65" />
              </g>
            ))}
            {[
              { x: 65, y: 44, s: 1.1 },
              { x: 24, y: 55, s: 0.84 },
              { x: 44, y: 29, s: 0.87 },
              { x: 85, y: 22, s: 0.8 },
              { x: 105, y: 46, s: 0.86 },
              { x: 91, y: 73, s: 0.75 },
            ].map((flower, index) => (
              <g
                key={index}
                transform={`translate(${flower.x} ${flower.y}) scale(${flower.s})`}
              >
                {Array.from({ length: 17 }, (_, petal) => (
                  <path
                    key={petal}
                    d="M-1.8-3Q-4-12 0-20 4-12 1.8-3Z"
                    fill={
                      petal % 3 === 0
                        ? "#b7a1cf"
                        : petal % 2
                          ? "#997bbd"
                          : "#a88bc8"
                    }
                    transform={`rotate(${(petal * 360) / 17})`}
                  />
                ))}
                <circle r="5.2" fill="#d6b153" />
                <circle cx="-1.1" cy="-1.4" r="3.1" fill="#e6c76e" />
                <path
                  d="M-3 1h1M1 2h1M1-2h1"
                  stroke="#b98c37"
                  strokeWidth=".9"
                />
              </g>
            ))}
          </>
        ) : (
          <>
            {Array.from({ length: 23 }, (_, blade) => {
              const offset = Math.sin(blade * 2.4) * 44;
              const top = 35 + ((blade * 17) % 54);
              const base = 65 + Math.sin(blade * 1.8) * 8;
              return (
                <path
                  key={blade}
                  d={`M${base} 146Q${60 + offset * 0.42} ${top + 38} ${65 + offset} ${top}Q${64 + offset * 0.61} ${top + 53} ${base + 2.2} 146Z`}
                  fill={
                    blade % 3 === 0
                      ? "#91aaa1"
                      : blade % 2
                        ? "#72968d"
                        : "#628781"
                  }
                />
              );
            })}
            {[
              { x: 42, y: 31, bend: -7 },
              { x: 66, y: 17, bend: 2 },
              { x: 86, y: 37, bend: 9 },
              { x: 55, y: 48, bend: -3 },
              { x: 102, y: 55, bend: 8 },
            ].map((stem, index) => (
              <g key={index}>
                <path
                  d={`M${62 + index * 2} 146Q${stem.x - stem.bend} 81 ${stem.x} ${stem.y}`}
                  stroke={index % 2 ? "#9d916e" : "#a58b68"}
                  strokeWidth="1.5"
                />
                {[0, 1, 2].map((node) => (
                  <g
                    key={node}
                    transform={`translate(${stem.x - stem.bend * node * 0.12} ${stem.y + node * 13}) rotate(${index % 2 ? 20 : -16})`}
                  >
                    <path
                      d="M0 9 3-6M0 7-4-1"
                      stroke="#b29a72"
                      strokeWidth=".9"
                    />
                    <path
                      d="M1 4-3-7M2 1 1-11M2 1 6-10M0 6-7-2M1 4 8-5"
                      stroke={index % 2 ? "#d0cbb0" : "#c4c5b1"}
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>
            ))}
          </>
        )}
      </svg>
    );
  }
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
