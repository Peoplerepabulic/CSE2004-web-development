import type { GardenPlant } from "../../data/gardenData";

export function PlantSymbol({ plant }: { plant: GardenPlant }) {
  return (
    <svg
      viewBox="0 0 64 72"
      className="plant-symbol"
      aria-hidden="true"
      fill="none"
    >
      <ellipse cx="32" cy="64" rx="20" ry="4" fill="#426d5c" opacity="0.09" />
      {plant.kind === "tree" ? (
        <>
          <path
            d="M32 63V28m0 18L20 33m12 6 12-12"
            stroke="#94765b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="m9 29 6-13 15-4 15 4 9 13-5 14-17 3-18-5Z"
            fill={plant.color}
          />
          <path d="m16 16 7-9 15-2 11 10-4 13-17 3-12-6Z" fill="#e8b39d" />
          <circle cx="19" cy="32" r="3" fill="#f8d7ba" />
          <circle cx="42" cy="22" r="3" fill="#f8d7ba" />
        </>
      ) : plant.kind === "seedling" ? (
        <>
          <path d="m19 47 4 17h18l4-17Z" fill="#ce9d80" />
          <path d="M17 44h30v6H17Z" fill="#deb69a" />
          {plant.id === "nursery-sage" ? (
            <>
              <path
                d="M32 46Q25 32 20 24M32 46V17M32 46Q40 32 45 27M31 44 16 36M33 42 42 15"
                stroke="#648064"
                strokeWidth="1.8"
              />
              {[
                [20, 24],
                [32, 17],
                [45, 27],
                [16, 36],
                [42, 15],
              ].map(([x, y], i) => (
                <path
                  key={i}
                  d={`M${x - 7} ${y - 4}q7-7 14 0l-1 7q-6 6-12 0Z`}
                  fill={i % 2 ? "#a4b68b" : plant.color}
                />
              ))}
            </>
          ) : plant.id === "nursery-coral" ? (
            <>
              {[-26, 0, 26].map((angle, i) => (
                <g key={angle} transform={`rotate(${angle} 32 45)`}>
                  <path
                    d="M32 45Q27 26 32 11"
                    stroke="#9d8068"
                    strokeWidth="1.5"
                  />
                  {[19, 27, 35].map((y) => (
                    <path
                      key={y}
                      d={`M30 ${y + 3}q-11-2-10-9 8 0 10 9Zm1-3q2-10 10-9 0 8-10 9Z`}
                      fill={i % 2 ? plant.color : "#d8a18b"}
                    />
                  ))}
                </g>
              ))}
            </>
          ) : (
            <>
              <path
                d="M32 45Q15 45 11 25q16 1 21 20ZM32 45q17 0 21-20-16 1-21 20Z"
                fill="#a3ac79"
              />
              <path
                d="M32 44Q18 31 24 16q12 9 8 28Zm0 0q14-13 8-28-12 9-8 28Z"
                fill={plant.color}
              />
              <path d="M32 43q-8-17 0-32 9 15 0 32Z" fill="#c6cd93" />
              <path
                d="M32 45Q19 42 17 34q10 0 15 11Zm0 0q13-3 15-11-10 0-15 11Z"
                fill="#d4d7a1"
              />
            </>
          )}
        </>
      ) : (
        <>
          {[20, 32, 44].map((x, i) => (
            <g key={x}>
              <path
                d={`M${x} 63V${25 + (i % 2) * 6}`}
                stroke="#648064"
                strokeWidth="2"
              />
              <path
                d={`M${x} 49q-12 0-11-10 10 1 11 10Zm0 6q10 0 11-9-10 0-11 9Z`}
                fill="#93ad7c"
              />
              {plant.id === "violet-flowers" ? (
                <>
                  {[0, 1, 2, 3].map((t) => (
                    <ellipse
                      key={t}
                      cx={x}
                      cy={30 + (i % 2) * 5 - t * 5}
                      rx={6 - t}
                      ry="4"
                      fill={t % 2 ? "#c8bbdf" : plant.color}
                    />
                  ))}
                </>
              ) : (
                <>
                  {[0, 1, 2, 3, 4, 5].map((p) => (
                    <ellipse
                      key={p}
                      cx={x}
                      cy={19 + (i % 2) * 6}
                      rx="3.5"
                      ry="7"
                      fill={plant.color}
                      transform={`rotate(${p * 60} ${x} ${26 + (i % 2) * 6})`}
                    />
                  ))}
                  <circle cx={x} cy={26 + (i % 2) * 6} r="4" fill="#a67b4b" />
                </>
              )}
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
