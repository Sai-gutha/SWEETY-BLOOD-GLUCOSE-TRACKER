export function Brand() {
  return (
    <div className="brand flex items-center gap-2">
      <svg width="34" height="40" viewBox="0 0 40 46" aria-hidden="true">
        <path
          d="M20 1C17 8 2 19 2 28a18 18 0 0 0 36 0C38 19 23 8 20 1"
          fill="#147d64"
        />
        <path
          d="M7 28h8l4-9 4 15 3-6h7"
          fill="none"
          stroke="white"
          strokeWidth="2.7"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      Sweety
    </div>
  );
}
export function Landscape() {
  return (
    <svg
      aria-hidden="true"
      className="landscape"
      viewBox="0 0 640 430"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="field" x2="1" y2=".45">
          <stop stopColor="#56b497" />
          <stop offset="1" stopColor="#17856d" />
        </linearGradient>
        <g id="tree">
          <path
            d="M0 0C-34 1-18-100 0-103C16-100 30 0 0 0"
            fill="currentColor"
          />
          <path
            d="M0 14V-75M0-20l-10-16M0-39l8-11"
            stroke="#145949"
            strokeWidth="2"
            fill="none"
          />
        </g>
        <g id="leaf">
          <path d="M0 0Q-54-32-15-108Q23-41 0 0" fill="currentColor" />
          <path d="M0 0L-13-88" stroke="#fff" opacity=".32" fill="none" />
        </g>
      </defs>
      <circle cx="418" cy="139" r="83" fill="#fff7cf" />
      <g fill="none" stroke="#317b68" strokeWidth="3" strokeLinecap="round">
        <path d="M205 89q12-1 19 10 5-14 18-16M257 48q9-1 15 7 3-11 13-12M290 101q7-1 12 6 4-10 12-11" />
      </g>
      <path fill="#b3e4cf" d="M0 140Q90 123 205 190T430 187T640 106V430H0" />
      <path fill="#86ceb3" d="M0 133Q102 148 186 211T420 231T640 146V430H0" />
      <path fill="url(#field)" d="M0 263Q130 184 291 253T640 215V430H0" />
      <path fill="#0f715c" d="M0 216Q133 226 256 315T640 305V430H0" />
      <path fill="#075745" d="M0 388Q164 396 339 315T640 237V430H0" />
      <path
        fill="#d5f3d6"
        d="M310 239Q485 261 332 301T285 430H161Q100 365 301 310T310 239"
      />
      <use
        href="#tree"
        transform="translate(119 247) scale(1.12)"
        color="#25876e"
      />
      <use
        href="#tree"
        transform="translate(157 257) scale(.8)"
        color="#349979"
      />
      <use
        href="#tree"
        transform="translate(510 272) scale(.8)"
        color="#176c55"
      />
      <use
        href="#tree"
        transform="translate(546 260) scale(1.3)"
        color="#0e614e"
      />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i}>
          <use
            href="#leaf"
            transform={`translate(580 445) rotate(${i * 20 - 70}) scale(${1.1 + i * 0.17})`}
            color={["#278f70", "#0d725d", "#35997c"][i % 3]}
          />
          <use
            href="#leaf"
            transform={`translate(60 449) rotate(${i * 21 - 48}) scale(${1.8 - i * 0.13})`}
            color={["#329b7a", "#0a5745", "#16866b"][i % 3]}
          />
        </g>
      ))}
    </svg>
  );
}
