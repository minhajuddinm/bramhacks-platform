// Hero illustration: Earth's limb with a Brampton street grid, two orbits and
// satellites linked to a ground station. Pure SVG, decorative.
export function OrbitArt() {
  const dots: [number, number][] = [];
  for (let x = 120; x <= 480; x += 24) for (let y = 470; y <= 600; y += 22) {
    const dx = x - 300, dy = y - 760;
    if (dx * dx + dy * dy < 300 * 300) dots.push([x, y]);
  }
  return (
    <svg viewBox="0 0 600 600" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="glow" cx="50%" cy="100%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".28" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="earth"><circle cx="300" cy="760" r="300" /></clipPath>
      </defs>
      <circle cx="300" cy="300" r="290" fill="url(#glow)" />
      {/* stars */}
      {[[72, 90], [520, 70], [470, 190], [110, 260], [560, 330], [40, 400], [250, 40], [380, 120]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} fill="#fff" opacity={i % 2 ? 0.55 : 0.85} />
      ))}
      {/* earth */}
      <circle cx="300" cy="760" r="300" fill="#0c1a6b" />
      <g clipPath="url(#earth)">
        {dots.map(([x, y], i) => <rect key={i} x={x - 4} y={y - 4} width="8" height="8" rx="1.5" fill={i % 11 === 3 ? '#ff6a2b' : '#3b5af0'} />)}
        <path d="M60 520 C200 500 260 560 560 515" stroke="#7fb2ff" strokeWidth="3" fill="none" opacity=".7" />
      </g>
      <circle cx="300" cy="760" r="300" fill="none" stroke="#9fb0ff" strokeWidth="2" />
      {/* orbits */}
      <g className="spin-slow">
        <ellipse cx="300" cy="300" rx="250" ry="250" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1.5" strokeDasharray="3 7" />
        <circle cx="300" cy="50" r="7" fill="#fff" />
      </g>
      <g className="spin">
        <ellipse cx="300" cy="300" rx="190" ry="190" fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth="1.5" />
        <g transform="translate(486 262) rotate(20)">
          <rect x="-26" y="-6" width="18" height="12" fill="#9fb0ff" />
          <rect x="8" y="-6" width="18" height="12" fill="#9fb0ff" />
          <rect x="-8" y="-10" width="16" height="20" rx="3" fill="#fff" />
          <circle cx="0" cy="0" r="3" fill="#ff6a2b" />
        </g>
      </g>
      {/* ground station and link */}
      <path d="M300 462 L300 432" stroke="#fff" strokeWidth="3" />
      <path d="M282 432 a18 18 0 0 1 36 0 z" fill="#fff" />
      <path d="M300 420 L420 170" stroke="#ff6a2b" strokeWidth="2.5" strokeDasharray="6 8">
        <animate attributeName="stroke-dashoffset" from="28" to="0" dur="1.4s" repeatCount="indefinite" />
      </path>
      <g transform="translate(420 170)">
        <circle r="16" fill="#ff6a2b" opacity=".25" />
        <circle r="7" fill="#ff6a2b" />
      </g>
    </svg>
  );
}
