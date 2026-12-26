import { memo } from "react";
import { Bell, Crown, Star } from "lucide-react";
import { fruits, gems } from "../party";
const colors = [
  "#ca1937",
  "#f5b311",
  "#724497",
  "#d78b1c",
  "#173328",
  "#b4141f",
];
const jewels = [
  "#dadfff",
  "#ffc549",
  "#4b9aff",
  "#ff4361",
  "#44e19a",
  "#ffdf79",
];
// Distinct cuts keep adjacent gems legible even without hue.
const cuts = [
  [
    [7, 34],
    [24, 12],
    [76, 12],
    [93, 34],
    [50, 91],
  ],
  [
    [50, 5],
    [91, 48],
    [50, 95],
    [9, 48],
  ],
  [
    [32, 7],
    [68, 7],
    [93, 32],
    [93, 68],
    [68, 93],
    [32, 93],
    [7, 68],
    [7, 32],
  ],
  [
    [50, 5],
    [93, 37],
    [76, 89],
    [24, 89],
    [7, 37],
  ],
  [
    [27, 8],
    [73, 8],
    [85, 20],
    [85, 80],
    [73, 92],
    [27, 92],
    [15, 80],
    [15, 20],
  ],
];
function Jewel({ n }: { n: number }) {
  const outline = cuts[n];
  const table = outline.map(([x, y]) => [
    50 + (x - 50) * 0.56,
    46 + (y - 50) * 0.56,
  ]);
  return (
    <svg viewBox="0 0 100 100" className="cut">
      <polygon
        points={outline.join(" ")}
        fill="currentColor"
        stroke="#fff9"
        strokeWidth="2"
      />
      {outline.map((a, i) => {
        const j = (i + 1) % outline.length;
        const [x, y] = a;
        return (
          <polygon
            key={i}
            points={[a, outline[j], table[j], table[i]].join(" ")}
            fill={
              y < 40 ? (x < 50 ? "#fff9" : "#fffc") : x > 50 ? "#0006" : "#0003"
            }
            stroke="#fff5"
            strokeWidth=".8"
          />
        );
      })}
      <polygon
        points={table.join(" ")}
        fill="#fff1"
        stroke="#fffb"
        strokeWidth="1.6"
      />
      <path
        d="M30 16L33 27L45 30L33 33L30 46L27 33L15 30L27 27Z"
        fill="white"
      />
    </svg>
  );
}
function Face({ n, vault }: { n: number; vault: boolean }) {
  if (n === 6)
    return (
      <span className="symbol scatter" aria-label="Star">
        <Star fill="currentColor" />
      </span>
    );
  const Icon = vault ? (n === 5 ? Crown : null) : n === 3 ? Bell : null;
  return (
    <span
      className="symbol"
      aria-label={(vault ? gems : fruits)[n]}
      style={{ color: (vault ? jewels : colors)[n] }}
    >
      {Icon ? (
        <Icon fill="currentColor" />
      ) : vault ? (
        <Jewel n={n} />
      ) : n < 3 ? (
        <svg viewBox="0 0 100 100" className="fruit">
          <path
            stroke="#543412"
            strokeWidth="5"
            fill="none"
            d={n === 0 ? "M27 63Q57 48 51 9Q79 24 75 66" : "M52 10L50 45"}
          />
          <path
            fill="#418436"
            stroke="#2c6727"
            strokeWidth="2"
            d="M53 16Q21 -2 12 24Q31 35 53 16Z"
          />
          {(n === 0
            ? [
                [28, 67, 23],
                [72, 63, 21],
              ]
            : [[50, 57, 36]]
          ).map(([x, y, r]) => (
            <g key={x}>
              <circle
                cx={x}
                cy={y}
                r={r}
                fill="currentColor"
                stroke="#461219"
                strokeWidth="2"
              />
              <path
                fill="#30041b40"
                d={`M${x - r} ${y}q${r} ${r * 1.28} ${r * 2} 0a${r} ${r} 0 0 1 ${-2 * r} 0`}
              />
              <ellipse
                cx={x - r * 0.32}
                cy={y - r * 0.43}
                rx={r * 0.29}
                ry={r * 0.16}
                fill="#fffb"
              />
            </g>
          ))}
        </svg>
      ) : n === 4 ? (
        <b>BAR</b>
      ) : (
        <em>7</em>
      )}
    </span>
  );
}

export const SymbolFace = memo(Face);
