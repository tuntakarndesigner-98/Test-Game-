import { AstronautRank } from '../types/game';

interface RankBadgeProps {
  rank: AstronautRank;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Custom metallic vector Astronaut Rank Badge displaying shield tier,
 * wings (Rank 5+), crown (Rank 15+), chevrons, and stars.
 */
export function RankBadge({ rank, size = 'md' }: RankBadgeProps) {
  const px = size === 'sm' ? 36 : size === 'lg' ? 112 : 64;
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
      aria-label={`ตรายศ ${rank.titleTh}`}
    >
      {/* Spread Wings (Rank 5+) */}
      {rank.hasWings && (
        <g opacity="0.96">
          <path
            d="M36 52 L6 38 L14 52 L8 60 L22 64 L18 74 L38 66 Z"
            fill={rank.accentColor}
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M84 52 L114 38 L106 52 L112 60 L98 64 L102 74 L82 66 Z"
            fill={rank.accentColor}
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Crown (Rank 15+) */}
      {rank.hasCrown && (
        <path
          d="M42 26 L48 12 L60 21 L72 12 L78 26 Z"
          fill="#fde047"
          stroke="#0f172a"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}

      {/* Shield Outer Metallic Rim */}
      <path
        d="M60 20 L92 32 L88 74 L60 104 L32 74 L28 32 Z"
        fill={rank.tierColor}
        stroke={rank.accentColor}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M60 27 L85 37 L82 71 L60 95 L38 71 L35 37 Z"
        fill="#070c1a"
        fillOpacity="0.45"
        stroke={rank.accentColor}
        strokeWidth="1.2"
        strokeOpacity="0.65"
      />

      {/* Rocket / Astronaut Orbit Emblem */}
      <path
        d="M60 36 L67 54 L60 50 L53 54 Z"
        fill="#ffffff"
      />

      {/* Chevrons */}
      {Array.from({ length: rank.chevrons }).map((_, idx) => {
        const y = 62 + idx * 8;
        return (
          <path
            key={idx}
            d={`M46 ${y} L60 ${y + 6} L74 ${y}`}
            stroke={rank.accentColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}

      {/* Rank Stars Row */}
      {Array.from({ length: rank.stars }).map((_, idx) => {
        const totalW = (rank.stars - 1) * 11;
        const cx = 60 - totalW / 2 + idx * 11;
        const cy = 90 - Math.abs(idx - (rank.stars - 1) / 2) * 2.2;
        return (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="3.6"
            fill="#fde047"
            stroke="#0f172a"
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}
