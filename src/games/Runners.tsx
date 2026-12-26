const coats = [
  "#743c21",
  "#272326",
  "#ad5421",
  "#e2d4b7",
  "#512419",
  "#a35321",
];
export function Runner({
  i,
  dog,
  silk,
}: {
  i: number;
  dog: boolean;
  silk: string;
}) {
  const coat = coats[i];
  return (
    <>
      <ellipse cx="-45" cy="2" rx="39" ry="3.7" fill="#29150055" />
      <path
        d="M-100 -5l13 -2M-78 -3l-4 -1M-89 -10l-4 -1"
        stroke="#ffdfac88"
        strokeWidth="2"
        strokeLinecap="round"
        data-dust=""
      />
      <g transform={dog ? "translate(0 -3) scale(1 .86)" : ""}>
        <path
          fill={dog ? coat : "#21120d"}
          d={
            dog
              ? "M-66 -32Q-99 -36 -98 -15Q-94 -31 -67 -29Z"
              : "M-63 -31Q-73 -41 -82 -34T-101 -27L-86 -26 -96 -23Q-87 -20 -79 -26T-63 -28Z"
          }
        />
        {[0, 1, 2, 3].map((j) => {
          const back = j < 2,
            c = j % 2 ? coat : "#342019";
          return (
            <g data-leg="" key={j}>
              <path
                d={back ? "M-61 -24L-68 -12" : "M-29 -24L-22 -12"}
                stroke={c}
                strokeWidth={dog ? 4 : 6}
                fill="none"
                strokeLinecap="round"
              />
              <g>
                <path
                  d={back ? "M-68 -12L-61 -1" : "M-22 -12L-26 -1"}
                  stroke={c}
                  strokeWidth={dog ? 2.6 : 3.5}
                  strokeLinecap="round"
                />
                <path
                  d={back ? "M-62 0h6" : "M-27 0h6"}
                  stroke={dog ? c : "#16100c"}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })}
        {dog ? (
          <>
            <path
              fill={coat}
              d="M-75 -28Q-71 -41 -58 -37L-35 -35Q-28 -34 -15 -41L-7 -39 -2 -36 0 -33 -12 -32Q-20 -31 -24 -23Q-33 -15 -44 -24T-64 -19Z"
            />
            <path d="M-13 -41L-24 -46 -18 -37" fill="#312019" />
            <circle cx="-2" cy="-34" r="2" />
            <path d="M-23 -38l4 7" stroke={silk} strokeWidth="3" />
            <path d="M-56 -37L-34 -36 -36 -20 -55 -26Z" fill={silk} />
          </>
        ) : (
          <>
            <path
              fill={coat}
              d="M-72 -25Q-73 -37 -62 -38Q-49 -34 -37 -35Q-28 -44 -19 -49L-15 -54 -13 -48 -9 -49 -10 -45 -1 -35Q1 -28 -6 -30L-15 -35Q-21 -34 -21 -25Q-21 -12 -37 -17Q-48 -16 -56 -20Q-66 -13 -72 -25"
            />
            <path
              fill="#231712"
              d="M-15 -48Q-26 -52 -38 -36L-43 -34 -31 -36 -32 -33Z"
            />
            <path
              d="M-10 -44L-17 -35L-5 -32"
              stroke="#22160d"
              fill="none"
              strokeWidth="2"
            />
            <path d="M-5 -36Q-10 -27 -36 -36" stroke="#efd4a4" fill="none" />
            <path
              d="M-60 -35Q-49 -30 -34 -36L-36 -19H-57Z"
              fill={silk}
              stroke="#ebd8a6"
            />
            <path
              d="M-51 -36l13 3 -4 10"
              stroke="#fff9e5"
              fill="none"
              strokeWidth="5"
            />
            <path
              d="M-40 -29l-3 7 5 1"
              stroke="#171310"
              strokeWidth="4"
              fill="none"
            />
            <path
              d="M-52 -37l14 -11 9 11"
              stroke={silk}
              strokeWidth="8"
              fill="none"
              strokeLinejoin="round"
            />
            <path
              d="M-48 -40l4 4M-36 -44l6 5"
              stroke="white"
              strokeWidth="2.5"
            />
            <circle cx="-32" cy="-51" r="6" fill="#e4a972" />
            <path fill={silk} d="M-39 -52q4 -14 14 -2l4 2Z" />
            <path stroke="#241e18" d="M-35 -51l9 1" strokeWidth="3" />
          </>
        )}
        <circle cx="-10" cy={dog ? -38 : -41} r="1.4" fill="#111" />
        <path fill="#fff3" d="M-68 -31q3 -8 13 -4l-11 7z" />
        <text
          x={dog ? -50 : -55}
          y={dog ? -26 : -22}
          fontSize="11"
          fill="#fff"
          stroke="#321e1277"
          paintOrder="stroke"
          fontWeight="bold"
        >
          {i + 1}
        </text>
      </g>
    </>
  );
}
export function Grandstand() {
  return (
    <>
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#070c20" />
          <stop offset="1" stopColor="#67454a" />
        </linearGradient>
        <radialGradient id="flood">
          <stop stopColor="#fff9e3" stopOpacity=".84" />
          <stop offset="1" stopColor="#ffce84" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="stands"
          width="225"
          height="100"
          patternUnits="userSpaceOnUse"
          y="-80"
        >
          <path d="M0 33H225V100H0Z" fill="#141420" />
          {Array.from({ length: 165 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 71) % 225}
              cy={50 + ((i * 49) % 42)}
              r="2.1"
              fill={
                [
                  "#e4ba87",
                  "#6c5661",
                  "#41515f",
                  "#472727",
                  "#ad7754",
                  "#22243a",
                ][i % 6]
              }
            />
          ))}
          <path d="M81 20V85" stroke="#55505a" strokeWidth="6" />
          <rect
            x="53"
            y="10"
            width="56"
            height="16"
            fill="#fcf4dc"
            stroke="#eec270"
            strokeDasharray="3 5"
            strokeWidth="4"
          />
          <circle cx="81" cy="17" r="75" fill="url(#flood)" />
          <path d="M53 24H109L180 100H-20Z" fill="#ffdd9822" />
        </pattern>
      </defs>
      <rect y="-80" width="910" height="94" fill="url(#sky)" />
      <rect y="-80" width="910" height="94" fill="url(#stands)" />
      <rect width="910" height="20" y="-6" fill="#07291f" />
      {Array.from({ length: 7 }, (_, i) => (
        <text
          key={i}
          fill="#f7d694"
          x={i * 136 + 5}
          y="9"
          fontSize="13"
          letterSpacing="2"
          fontFamily="Georgia"
        >
          ♠ CASINO NIGHT
        </text>
      ))}
    </>
  );
}
