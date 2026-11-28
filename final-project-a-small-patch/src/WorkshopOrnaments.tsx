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
    <path
      d={`M${x} ${y - size}q0 ${size} ${size} ${size}q-${size} 0 -${size} ${size}q0 -${size} -${size} -${size}q${size} 0 ${size} -${size}Z`}
      fill={GOLD}
      stroke="none"
    />
  );
}

/** A botanical bookplate: an open crescent cradles a small growing sprig. */
export function WorkshopCrest(props: OrnamentProps) {
  return (
    <svg
      width="160"
      height="160"
      {...props}
      viewBox="0 0 160 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M23 92a59 59 0 0 1 57-71M139 71a59 59 0 0 1-61 70"
        opacity=".25"
      />
      <path
        d="M29 98a54 54 0 0 1 41-70M132 92a54 54 0 0 1-46 43"
        opacity=".15"
      />
      <path
        d="M100 35C72 22 39 43 39 75c0 29 27 51 54 45C65 113 55 90 60 69c5-20 20-31 40-34Z"
        fill={GOLD}
        fillOpacity=".15"
        stroke={GOLD}
        strokeWidth="1.7"
      />
      <path d="M46 67c-5 20 4 38 20 46" stroke={GOLD} opacity=".5" />
      <g stroke={SAGE} strokeWidth="1.5">
        <path d="M105 125c-15-19-20-42-15-69M99 115c9-14 16-27 19-41M94 101 75 82" />
        <g fill={SAGE} fillOpacity=".18">
          <path d="M90 79c-12-3-16-11-14-19 10 2 16 10 14 19Z" />
          <path d="M90 70c0-11 5-18 13-20 1 9-3 17-13 20Z" />
          <path d="M91 96c-12 0-20-6-22-14 12-1 19 4 22 14Z" />
          <path d="M92 89c2-12 8-19 17-19-1 11-6 17-17 19Z" />
          <path d="M106 103c-2-10 2-18 9-23 4 9 1 17-9 23Z" />
          <path d="M111 94c10-2 17-8 18-16-10 0-17 6-18 16Z" />
          <path d="M99 114c-11 1-19-3-24-10 10-3 19 1 24 10Z" />
        </g>
        <path d="m90 57-1-8m28 27 3-8" />
      </g>
      <g fill={GOLD} stroke="none">
        <circle cx="89" cy="47" r="2.2" />
        <circle cx="121" cy="65" r="2" />
        <circle cx="73" cy="126" r="1.3" />
        <circle cx="118" cy="33" r="1.3" />
      </g>
      <LittleStar x={113} y={46} size={5} />
      <LittleStar x={32} y={112} size={3} />
      <LittleStar x={77} y={17} size={3.5} />
      <path d="m97 127 13-5m-8 8 10-4" stroke={GOLD} />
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
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M24 5C14 3 5 11 5 21s9 17 19 14C14 32 11 24 14 16c2-6 6-9 10-11Z"
        fill={GOLD}
        fillOpacity=".18"
        stroke={GOLD}
      />
      <path d="M26 34c-4-6-5-12-3-20" />
      <path
        d="M23 23c-6-1-8-5-7-9 5 1 8 4 7 9ZM23 25c0-6 4-10 10-10 0 6-4 10-10 10Z"
        fill={SAGE}
        fillOpacity=".3"
        stroke={SAGE}
      />
      <LittleStar x={31} y={8} size={3} />
      <circle cx="30" cy="32" r="1" fill={GOLD} stroke="none" />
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
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M17 15c72 10 171 10 266-1" opacity=".35" />
      <path d="M66 20v21m76-18v12m87-15v24" stroke={GOLD} opacity=".75" />
      <g stroke={SAGE}>
        <path d="m66 42-19 62m19-62 3 75m-3-75 24 62" />
        <g fill={SAGE} fillOpacity=".18">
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
      <g stroke={SAGE}>
        <path d="m142 37-17 56m17-56 1 68m-1-68 19 53M134 64l-10 2m15 8 10-4m2-8 9 1" />
        <g fill={SAGE} fillOpacity=".2">
          <path d="M135 61c-9-3-13-9-11-15 9 2 13 8 11 15ZM149 60c6-5 7-12 3-17-7 5-8 11-3 17Z" />
          <path d="M142 84c-8-4-11-10-8-16 8 3 11 9 8 16Z" />
        </g>
      </g>
      <g stroke={GOLD} fill={GOLD} fillOpacity=".16">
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
      </g>
      <g stroke={GOLD}>
        <path
          d="M219 44h20v13c0 7 14 10 14 23v31c0 7-5 10-11 10h-26c-6 0-11-3-11-10V80c0-13 14-16 14-23Z"
          fill={GOLD}
          fillOpacity=".04"
        />
        <path d="M218 44v-8h22v8m-21-5h21" />
        <path
          d="M208 96c12-3 29 3 42-1v16c0 4-3 7-8 7h-26c-5 0-8-3-8-7Z"
          fill={SAGE}
          fillOpacity=".14"
          stroke="none"
        />
        <path d="M212 83v22" opacity=".45" />
        <rect x="217" y="77" width="25" height="25" rx="3" opacity=".65" />
      </g>
      <path
        d="m226 95 7-13m-4 8c-5-1-6-4-4-7 4 1 6 3 4 7Zm0 0c0-4 3-6 7-5-1 4-3 6-7 5Z"
        stroke={SAGE}
      />
      <LittleStar x={191} y={54} size={4} />
      <LittleStar x={271} y={93} size={3} />
      <circle cx="181" cy="105" r="1.3" fill={GOLD} stroke="none" />
    </svg>
  );
}
