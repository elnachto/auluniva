import { useId } from 'react';
import type { ActivityKind } from './types';

export interface VolumeObjectProps {
  kind: ActivityKind;
  size?: 'sm' | 'md' | 'lg';
  value?: string | number;
  float?: boolean;
  className?: string;
}

export function VolumeObject({
  kind,
  size = 'md',
  value,
  float = false,
  className = '',
}: VolumeObjectProps) {
  const scope = useId().replace(/:/g, '');
  const slabFace = `${scope}-sf`;
  const slabEdge = `${scope}-se`;
  const tileFace = `${scope}-tf`;
  const tileEdge = `${scope}-te`;
  const sphereGrad = `${scope}-sg`;
  const shadowGrad = `${scope}-sh`;

  return (
    <div
      className={`ap3-volume-object ${className}`.trim()}
      data-kind={kind}
      data-size={size}
      data-float={float ? 'true' : 'false'}
      aria-hidden="true"
    >
      <svg viewBox="0 0 240 240" fill="none" focusable="false">
        <defs>
          <linearGradient
            id={slabFace}
            x1="34"
            y1="24"
            x2="206"
            y2="212"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="var(--ap3-slab-light)" />
            <stop offset="0.4" stopColor="var(--ap3-slab-mid)" />
            <stop offset="1" stopColor="var(--ap3-slab-dark)" />
          </linearGradient>
          <linearGradient
            id={slabEdge}
            x1="34"
            y1="40"
            x2="216"
            y2="220"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="var(--ap3-slab-edge-top)" />
            <stop offset="1" stopColor="var(--ap3-slab-edge-bottom)" />
          </linearGradient>
          <linearGradient
            id={tileFace}
            x1="28"
            y1="24"
            x2="210"
            y2="210"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="var(--ap3-tile-light)" />
            <stop offset="0.55" stopColor="var(--ap3-tile-mid)" />
            <stop offset="1" stopColor="var(--ap3-tile-dark)" />
          </linearGradient>
          <linearGradient
            id={tileEdge}
            x1="28"
            y1="44"
            x2="216"
            y2="216"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="var(--ap3-tile-edge-top)" />
            <stop offset="1" stopColor="var(--ap3-tile-edge-bottom)" />
          </linearGradient>
          <radialGradient id={sphereGrad} cx="0.34" cy="0.3" r="0.7">
            <stop offset="0" stopColor="var(--ap3-sphere-highlight)" />
            <stop offset="0.52" stopColor="var(--ap3-slab-mid)" />
            <stop offset="1" stopColor="var(--ap3-sphere-edge)" />
          </radialGradient>
          <radialGradient id={shadowGrad} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#252525" stopOpacity="0.16" />
            <stop offset="1" stopColor="#252525" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="122" cy="214" rx="74" ry="15" fill={`url(#${shadowGrad})`} />

        {kind === 'assignment' ? (
          <g>
            <g transform="rotate(-11 112 118)">
              <rect
                x="46"
                y="34"
                width="128"
                height="156"
                rx="28"
                fill={`url(#${slabEdge})`}
                transform="translate(12 10)"
              />
              <rect x="46" y="34" width="128" height="156" rx="28" fill={`url(#${slabFace})`} />
            </g>
            <g transform="rotate(6 132 124)">
              <rect
                x="74"
                y="56"
                width="112"
                height="134"
                rx="22"
                fill={`url(#${tileEdge})`}
                transform="translate(9 8)"
              />
              <rect x="74" y="56" width="112" height="134" rx="22" fill={`url(#${tileFace})`} />
              <rect
                x="96"
                y="88"
                width="66"
                height="9"
                rx="4.5"
                fill="var(--color-text)"
                opacity="0.82"
              />
              <rect
                x="96"
                y="109"
                width="54"
                height="7"
                rx="3.5"
                fill="var(--color-muted)"
                opacity="0.48"
              />
              <rect
                x="96"
                y="127"
                width="62"
                height="7"
                rx="3.5"
                fill="var(--color-muted)"
                opacity="0.36"
              />
              <circle cx="158" cy="162" r="9" fill={`url(#${sphereGrad})`} />
            </g>
          </g>
        ) : null}

        {kind === 'quiz' ? (
          <g>
            <g transform="rotate(14 128 134)">
              <rect
                x="64"
                y="66"
                width="124"
                height="124"
                rx="32"
                fill={`url(#${tileEdge})`}
                transform="translate(10 9)"
              />
              <rect x="64" y="66" width="124" height="124" rx="32" fill={`url(#${tileFace})`} />
            </g>
            <g>
              <circle
                cx="112"
                cy="110"
                r="64"
                fill="var(--ap3-sphere-edge)"
                transform="translate(8 9)"
              />
              <circle cx="112" cy="110" r="64" fill={`url(#${sphereGrad})`} />
              <path
                d="M84 112L103 130L142 91"
                stroke="#ffffff"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <circle
              cx="182"
              cy="54"
              r="13"
              fill="var(--ap3-sphere-edge)"
              transform="translate(3 4)"
            />
            <circle cx="182" cy="54" r="13" fill={`url(#${sphereGrad})`} />
          </g>
        ) : null}

        {kind === 'material' ? (
          <g>
            <g transform="rotate(-10 116 144)">
              <rect
                x="44"
                y="102"
                width="146"
                height="82"
                rx="22"
                fill={`url(#${slabEdge})`}
                transform="translate(10 9)"
              />
              <rect x="44" y="102" width="146" height="82" rx="22" fill={`url(#${slabFace})`} />
            </g>
            <g transform="rotate(-4 120 118)">
              <rect
                x="48"
                y="74"
                width="146"
                height="82"
                rx="22"
                fill={`url(#${tileEdge})`}
                transform="translate(9 8)"
              />
              <rect x="48" y="74" width="146" height="82" rx="22" fill={`url(#${tileFace})`} />
            </g>
            <g transform="rotate(4 124 90)">
              <rect
                x="52"
                y="44"
                width="146"
                height="82"
                rx="22"
                fill={`url(#${tileEdge})`}
                transform="translate(8 8)"
              />
              <rect x="52" y="44" width="146" height="82" rx="22" fill={`url(#${tileFace})`} />
              <rect x="68" y="60" width="14" height="50" rx="7" fill={`url(#${slabFace})`} />
              <rect
                x="96"
                y="72"
                width="76"
                height="9"
                rx="4.5"
                fill="var(--color-text)"
                opacity="0.78"
              />
              <rect
                x="96"
                y="92"
                width="54"
                height="7"
                rx="3.5"
                fill="var(--color-muted)"
                opacity="0.44"
              />
            </g>
          </g>
        ) : null}

        {kind === 'forum' ? (
          <g>
            <g transform="rotate(-8 104 96)">
              <path
                d="M44 74C44 54 60 38 80 38H154C174 38 190 54 190 74V112C190 132 174 148 154 148H96L64 170V148H80C60 148 44 132 44 112V74Z"
                fill={`url(#${slabEdge})`}
                transform="translate(10 9)"
              />
              <path
                d="M44 74C44 54 60 38 80 38H154C174 38 190 54 190 74V112C190 132 174 148 154 148H96L64 170V148H80C60 148 44 132 44 112V74Z"
                fill={`url(#${slabFace})`}
              />
            </g>
            <g transform="rotate(6 144 144)">
              <path
                d="M78 104C78 88 91 75 107 75H174C190 75 203 88 203 104V138C203 154 190 167 174 167H164V188L136 167H107C91 167 78 154 78 138V104Z"
                fill={`url(#${tileEdge})`}
                transform="translate(8 8)"
              />
              <path
                d="M78 104C78 88 91 75 107 75H174C190 75 203 88 203 104V138C203 154 190 167 174 167H164V188L136 167H107C91 167 78 154 78 138V104Z"
                fill={`url(#${tileFace})`}
              />
              <rect
                x="102"
                y="106"
                width="68"
                height="8"
                rx="4"
                fill="var(--color-text)"
                opacity="0.78"
              />
              <rect
                x="102"
                y="124"
                width="46"
                height="7"
                rx="3.5"
                fill="var(--color-muted)"
                opacity="0.45"
              />
            </g>
          </g>
        ) : null}

        {kind === 'grade' ? (
          <g>
            <g transform="rotate(-8 120 116)">
              <circle
                cx="118"
                cy="114"
                r="74"
                fill={`url(#${slabEdge})`}
                transform="translate(11 10)"
              />
              <circle cx="118" cy="114" r="74" fill={`url(#${slabFace})`} />
              <circle
                cx="118"
                cy="114"
                r="54"
                fill={`url(#${tileEdge})`}
                transform="translate(5 5)"
              />
              <circle cx="118" cy="114" r="54" fill={`url(#${tileFace})`} />
              {value !== undefined && value !== '' ? (
                <text
                  x="118"
                  y="129"
                  textAnchor="middle"
                  fill="var(--color-text)"
                  fontFamily="var(--font-heading)"
                  fontSize="44"
                  fontWeight="700"
                  letterSpacing="-0.04em"
                >
                  {String(value)}
                </text>
              ) : (
                <path
                  d="M95 116L111 131L142 98"
                  stroke="var(--color-brand)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
            <circle
              cx="186"
              cy="58"
              r="14"
              fill="var(--ap3-sphere-edge)"
              transform="translate(3 4)"
            />
            <circle cx="186" cy="58" r="14" fill={`url(#${sphereGrad})`} />
          </g>
        ) : null}
      </svg>
    </div>
  );
}
