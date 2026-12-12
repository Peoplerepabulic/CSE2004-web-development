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
      {plant.id === "mist-pine" ? (
        <>
          <path
            d="m28 64 5-14-3-10 5-12-2-13m-2 33L13 42m20-6 15-5M33 26 20 21m14-1 9-7"
            stroke="#9b8a73"
            strokeWidth="3.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {[
            [13, 43, -13, 1.05],
            [44, 33, 15, 1],
            [21, 24, -20, 0.85],
            [40, 17, 22, 0.72],
            [33, 12, 0, 0.7],
          ].map(([x, y, angle, size], i) => (
            <g
              key={y}
              transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}
            >
              <path
                d="M0 2-12-4l9 2-6-10 10 8L0-15l4 12 6-10-3 12 8-6-6 9Z"
                fill={i % 2 ? "#78968e" : "#8ca68b"}
              />
              <path
                d="M0 2-6-8 2-2 1-13 5-1 11-7 7 2Z"
                fill="#a3b39a"
              />
              <path d="M0 2 4-5 3 2Z" fill="#617f76" />
            </g>
          ))}
        </>
      ) : plant.id === "dusk-hydrangea" ? (
        <>
          <path
            d="M31 64 25 40 18 29m13 35 8-27 6-13M30 55l19-10"
            stroke="#819270"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M29 58 15 59 7 48l12 1Zm3-4 10-8 15 4-10 11Zm-5-9L12 42 8 33l13 3Zm9-6 8-7 13 3-12 9Z"
            fill="#8ca68b"
          />
          <path
            d="m7 48 22 10-11-3Zm25 6 25-4-16 6ZM8 33l19 12-12-6Z"
            fill="#71917b"
          />
          {[
            [16, 29, 1],
            [39, 18, 1.1],
            [46, 42, 0.97],
            [28, 42, 0.55],
          ].map(([x, y, size], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
              {[
                [-6, -2],
                [0, -6],
                [6, -2],
                [-4, 5],
                [4, 5],
              ].map(([px, py], j) => (
                <g
                  key={j}
                  transform={`translate(${px} ${py}) rotate(${j * 23})`}
                >
                  <path
                    d="M0 0Q-7 1-5-4q3-4 5 3 1-7 5-4 4 4-3 5 7 1 4 5-4 4-6-3-1 7-5 4-4-4 5-6Z"
                    fill={
                      i % 2
                        ? j % 2
                          ? "#b9afd0"
                          : "#a49acb"
                        : j % 2
                          ? "#b8c3cf"
                          : "#9cabbc"
                    }
                    stroke={i % 2 ? "#948db5" : "#91a1b3"}
                    strokeWidth="0.4"
                  />
                  <circle r="0.8" fill="#e8e4cd" />
                </g>
              ))}
            </g>
          ))}
        </>
      ) : plant.id === "splitleaf" ? (
        <>
          <path
            d="M31 51Q24 28 18 19m14 32q5-28 13-32M31 50 15 35m17 15 17-15M32 50V28"
            stroke="#71917b"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {[
            [18, 18, -27, 0.95],
            [45, 19, 30, 0.86],
            [15, 36, -35, 0.72],
            [48, 36, 35, 0.7],
            [34, 42, 0, 0.67],
          ].map(([x, y, angle, size], i) => (
            <g
              key={i}
              transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}
            >
              <path
                d="M0-6Q-8-15-13-6L-4-3l-9 1 1 6 9-3-7 6 4 5 4-8-1 12L0 20l4-7-1-9 5 8 4-6-8-5 10 2V-3L4-4l9-3Q8-15 0-6Z"
                fill={i % 2 ? "#8ca68b" : "#71917b"}
              />
              <path
                d="M0-6 1 19 4 13 3 4 8 12 12 6 4 1 14 3V-3L4-4l9-3Q8-15 0-6Z"
                fill="#9ab198"
              />
              <path d="M0-5 1 16" stroke="#63876d" strokeWidth="0.75" />
            </g>
          ))}
          <path d="M32 37q-8-8-4-13 9 0 4 13Z" fill="#b1be91" />
          <path d="m20 51 4 14h16l4-14Z" fill="#b78d7c" />
          <path d="m32 51 1 14h7l4-14Z" fill="#a77e6e" />
          <ellipse
            cx="32"
            cy="50"
            rx="13"
            ry="3.5"
            fill="#826d59"
            stroke="#c79c88"
            strokeWidth="3.5"
          />
        </>
      ) : plant.id === "mist-willow" ? (
        <>
          <path
            d="M31 64q-5-19 2-39m-2 23L18 31m14 6 15-12"
            stroke="#a58a6a"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {[
            [14, 19, 48],
            [21, 11, 41],
            [30, 8, 47],
            [39, 12, 44],
            [49, 19, 50],
            [55, 27, 54],
          ].map(([x, y, end], i) => (
            <g key={x}>
              <path
                d={`M33 27Q${x} ${y - 7} ${x} ${y + 8}L${x - 2} ${end}`}
                stroke="#849870"
                strokeWidth="1.2"
              />
              {[0, 1, 2, 3, 4].map((t) => (
                <path
                  key={t}
                  d={`M${x} ${y + t * 4}q-7 3-4 9l4-7q6 5 3 10l-3-8`}
                  fill={i % 2 ? "#9eae84" : "#7f9b7b"}
                />
              ))}
            </g>
          ))}
        </>
      ) : plant.id === "ivory-bells" ? (
        <>
          {[
            [19, 27],
            [32, 15],
            [44, 31],
          ].map(([x, y], i) => (
            <g key={x}>
              <path
                d={`M32 64Q${x - 4} 42 ${x} ${y}q3-6 8-2`}
                stroke="#7f956d"
                strokeWidth="1.8"
              />
              <path
                d={`M${x + 6} ${y - 3}q-5 5-5 12l5-1 4 3 4-2q-2-10-8-12Z`}
                fill="#eee9d8"
                stroke="#b3baa0"
                strokeWidth="0.9"
              />
              <path
                d={`M${x + 6} ${y + 7}l1 3`}
                stroke="#b5a96c"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d={`M${x} 47q-9-2-9-11 9 1 9 11Zm0 7q10-2 10-11-9 1-10 11Z`}
                fill={i % 2 ? "#9eae84" : "#7f9b7b"}
              />
            </g>
          ))}
          <path
            d="M32 64Q15 63 14 51q14 1 18 13Zm0 0q17-1 18-13-14 1-18 13Z"
            fill="#8ca68b"
          />
        </>
      ) : plant.id === "feather-fern" ? (
        <>
          <path d="m20 48 4 16h16l4-16Z" fill="#b78d7c" />
          <ellipse
            cx="32"
            cy="48"
            rx="13"
            ry="3.5"
            fill="#8d755e"
            stroke="#c7a08a"
            strokeWidth="3"
          />
          {[-60, -32, 0, 31, 59].map((a, i) => (
            <g key={a} transform={`rotate(${a} 32 47)`}>
              <path d="M32 47Q24 27 32 11" stroke="#718b66" strokeWidth="1.3" />
              {[17, 23, 29, 35].map((y, j) => (
                <path
                  key={y}
                  d={`M29 ${y + 7}q-${6 + j} -1-${8 + j} -7 8 0 ${8 + j} 7Zm0 0q${7 + j}-1 ${8 + j}-8-8 0-${8 + j} 8Z`}
                  fill={i % 2 ? "#9eae84" : "#7f9b7b"}
                />
              ))}
            </g>
          ))}
          <path
            d="M34 47V31c0-8 9-10 9-4 0 5-6 5-5 1"
            stroke="#a4b78e"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ) : plant.kind === "tree" ? (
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
