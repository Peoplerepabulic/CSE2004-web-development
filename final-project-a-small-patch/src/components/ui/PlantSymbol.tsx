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
          <path d="M32 46V25" stroke="#648064" strokeWidth="2" />
          <path
            d="M32 37C17 38 14 28 15 19c13 1 18 8 17 18Zm0-5c0-13 8-19 20-17 0 13-7 19-20 17Z"
            fill={plant.color}
          />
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
