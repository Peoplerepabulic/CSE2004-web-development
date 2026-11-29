import type { SVGProps } from "react";

type OrnamentProps = SVGProps<SVGSVGElement>;
const GOLD = "#cfb16f";
const SAGE = "#a8bc9b";

function LittleStar({
  x,
  y,
  size = 4,
}: {
  x: number;
  y: number;
  size?: number;
}) {
  return (
    <g stroke={GOLD} strokeWidth=".9" fill="none">
      <path d={`M${x - size} ${y + .6}l${size + .4} -.9 ${size * .8} -.4M${x + .6} ${y - size}l-.8 ${size + .5} .4 ${size * .75}`} />
      <path d={`M${x - 1.1} ${y - .8}l1.8 1.4`} opacity=".5" />
    </g>
  );
}

/** Uneven pen lines and short hatching suggest an old, handled bookplate. */
export function WorkshopCrest(props: OrnamentProps) {
  return (
    <svg
      width="160"
      height="160"
      {...props}
      viewBox="0 0 160 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M23 96c-4-17-1-32 8-43m4-7c10-14 22-20 40-24M137 74c4 14-1 31-8 40m-5 7c-12 12-29 18-43 18"
        opacity=".35"
      />
      <path
        d="m20 83 2 12m5-34 3-8m17-19 14-7m72 72-4 11m-15 20-12 6"
        opacity=".22"
        strokeWidth=".65"
      />
      <path
        d="M100 35C73 24 41 42 39 72c-1 15 5 27 14 37 12 12 25 15 40 11-12-4-24-13-29-24-5-9-7-17-4-27 4-19 19-31 40-34Z"
        fill={GOLD}
        fillOpacity=".07"
        stroke={GOLD}
        strokeWidth="1.45"
      />
      <path d="M94 34c-17-5-33 5-42 17M41 70c-3 15 2 29 12 39m7-39c3-15 10-22 21-29M54 106l9 8 11 5" stroke={GOLD} opacity=".45" strokeWidth=".7" />
      <path d="m44 74 5-4m-6 12 6-5m-3 13 6-6m-2 12 6-4m0 10 6-4m1 11 6-5m1 9 6-4" stroke={GOLD} opacity=".38" strokeWidth=".6" />
      <g stroke={SAGE} strokeWidth="1.25" transform="rotate(-7 99 107)">
        <path d="M105 125c-15-19-20-42-15-69M99 115c9-14 16-27 19-41M94 101 75 82" />
        <path d="M103 123c-9-14-13-29-14-42m1-13 1-11m10 54 7-14" opacity=".4" strokeWidth=".65" />
        <g fill={SAGE} fillOpacity=".08">
          <path d="M90 79c-12-3-16-11-14-19 10 2 16 10 14 19Z" />
          <path d="M90 70c0-11 5-18 13-20 1 9-3 17-13 20Z" />
          <path d="M91 96c-6 1-10-2-13-4l-3-1-6-9c7-2 16 3 22 14Z" />
          <path d="M92 89c2-12 8-19 17-19-1 11-6 17-17 19Z" />
          <path d="M106 103c-2-10 2-18 9-23 4 9 1 17-9 23Z" />
          <path d="M111 94c10-2 17-8 18-16-10 0-17 6-18 16Z" />
          <path d="M99 114c-11 1-19-3-24-10 10-3 19 1 24 10Z" />
        </g>
        <path d="m90 57-1-8m28 27 3-8" />
        <path d="m79 67 7 7m-9 13 8 6m14-36-7 10m10 14-8 5m25-1-6 5m-28 17 9 5" strokeWidth=".6" opacity=".6" />
      </g>
      <g fill={GOLD} stroke="none">
        <path d="m84 47 2-2 2 2-1 2-3-1Zm33 16 2-1 2 2-3 2Zm-45 63 2-1 1 2-3 1Zm46-93 2-1v2h-2Z" />
      </g>
      <LittleStar x={113} y={46} size={5} />
      <LittleStar x={32} y={112} size={3} />
      <LittleStar x={77} y={17} size={3.5} />
      <path d="m97 127 13-5m-8 8 10-4" stroke={GOLD} />
      <path d="m39 125 3-1m5 5 2-2m72-90 3 1m-5 83 5-2M58 24l2-2m18 111 4-1m-16 3 2 1" stroke={GOLD} strokeWidth=".55" opacity=".5" />
    </svg>
  );
}

/** A compact moon-and-sprig silhouette for the workshop's wordmark. */
export function WorkshopMark(props: OrnamentProps) {
  return (
    <svg
      width="40"
      height="40"
      {...props}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M24 5C14 3 6 10 5 20c-1 10 8 17 19 15-7-2-11-7-11-13 0-8 5-14 11-17Z"
        fill={GOLD}
        fillOpacity=".09"
        stroke={GOLD}
      />
      <path d="M7 17c-2 6 1 13 6 16m-4-8 3-2m-1 5 3-2" stroke={GOLD} strokeWidth=".55" opacity=".55" />
      <path d="M26 34c-4-6-5-12-3-20" />
      <path
        d="M23 23c-6-1-8-5-7-9 5 1 8 4 7 9ZM23 25c0-6 4-10 10-10 0 6-4 10-10 10Z"
        fill={SAGE}
        fillOpacity=".15"
        stroke={SAGE}
      />
      <LittleStar x={31} y={8} size={3} />
      <path d="m29 32 2-1m-5-19 1-2" stroke={GOLD} strokeWidth=".8" />
    </svg>
  );
}

/** Air-drying herbs and a corked glass bottle, with a transparent background. */
export function HangingHerbs(props: OrnamentProps) {
  return (
    <svg
      width="300"
      height="140"
      {...props}
      viewBox="0 0 300 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M17 15c18 1 31 5 50 5 24 1 48 5 72 3 48 2 94-4 144-9" opacity=".45" />
      <path d="m24 18 28 3m61 4 34 1m87-6 30-3" strokeWidth=".55" opacity=".25" />
      <path d="M66 20c-2 8 2 15 0 21m76-18-1 12m88-15c2 8-1 14 0 24" stroke={GOLD} opacity=".75" />
      <g stroke={SAGE} transform="rotate(6 66 42)">
        <path d="m66 42-19 62m19-62 3 75m-3-75 24 62" />
        <path d="m64 52-6 22m10 13 2 25m4-50 10 25" opacity=".4" strokeWidth=".6" />
        <g fill={SAGE} fillOpacity=".08">
          <path d="M59 66c-11-1-17-7-16-15 10 1 16 6 16 15ZM56 79c8-1 14-7 14-15-8 1-13 6-14 15Z" />
          <path d="M51 93c-10-2-15-8-14-15 10 1 15 7 14 15ZM67 91c-8-4-11-11-8-18 8 4 11 10 8 18Z" />
          <path d="M68 106c8-3 12-10 10-18-9 3-12 10-10 18ZM80 79c8-4 11-11 8-18-9 4-11 10-8 18Z" />
          <path d="M86 95c-9 0-15-6-15-13 9 0 15 5 15 13Z" />
        </g>
      </g>
      <path
        d="m60 40 12 4m-13 1 13 3m-5-6c-8-10-13-6-9-2 2 2 5 2 9 2Zm0 0c5-9 11-7 8-2-1 2-4 3-8 2Z"
        stroke={GOLD}
      />
      <g stroke={SAGE} transform="rotate(-5 142 37)">
        <path d="m142 37-17 56m17-56 1 68m-1-68 19 53M134 64l-10 2m15 8 10-4m2-8 9 1" />
        <g fill={SAGE} fillOpacity=".09">
          <path d="M135 61c-9-3-13-9-11-15 9 2 13 8 11 15ZM149 60c6-5 7-12 3-17-7 5-8 11-3 17Z" />
          <path d="M142 84c-8-4-11-10-8-16 8 3 11 9 8 16Z" />
        </g>
      </g>
      <g stroke={GOLD} fill={GOLD} fillOpacity=".09" transform="rotate(-5 142 37)">
        <ellipse cx="124" cy="96" rx="4" ry="8" transform="rotate(17 124 96)" />
        <ellipse cx="143" cy="108" rx="4" ry="8" />
        <ellipse
          cx="162"
          cy="94"
          rx="4"
          ry="8"
          transform="rotate(-16 162 94)"
        />
        <path d="m138 35 9 3m-10 2 10 3" fill="none" />
        <path d="m121 92 5 3m-6 1 5 3m16 7 4 2m-5 2 5 1m14-18 5-2m-4 5 5-2" strokeWidth=".55" opacity=".65" />
      </g>
      <g transform="rotate(-6 229 44)">
        <g stroke={GOLD}>
          <path
            d="m219 44 20-1 1 14c-1 7 13 11 13 24l-1 30c0 7-4 10-10 10l-26-1c-6 1-11-3-10-10l-1-30c0-13 13-16 14-23Z"
            fill={GOLD}
            fillOpacity=".04"
          />
          <path d="m218 44 1-8 21 1v7m-21-5 21 1m-15-3-1 4m9-3 1 4" />
          <path
            d="M208 96c12-3 29 3 42-1v16c0 4-3 7-8 7h-26c-5 0-8-3-8-7Z"
            fill={SAGE}
            fillOpacity=".14"
            stroke="none"
          />
          <path d="m213 79-1 12 1 14m-5-25c0-10 8-14 11-19m23 58 5-1 3-5" opacity=".45" strokeWidth=".65" />
          <path d="m217 79 24-2 2 23-24 3-2-24Zm2 2 20-2m-19 22 16-1" opacity=".65" strokeWidth=".8" />
          <path d="m210 109 2-1m29-39 3 2m1 34 2-2m-27 14 3 1m18-6 3-1m-26-38 2-1" strokeWidth=".6" opacity=".5" />
        </g>
        <path
          d="m226 95 7-13m-4 8c-5-1-6-4-4-7 4 1 6 3 4 7Zm0 0c0-4 3-6 7-5-1 4-3 6-7 5Z"
          stroke={SAGE}
        />
      </g>
      <LittleStar x={191} y={54} size={4} />
      <LittleStar x={271} y={93} size={3} />
      <path d="m181 105 2-1m-79 16 3-2m62 4 3 1m-136-6 2-1m227 10 3-2m-76-67 2 1" stroke={GOLD} opacity=".55" strokeWidth=".65" />
    </svg>
  );
}
