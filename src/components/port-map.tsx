// Labels are HTML, not SVG text, so they stay at 12px or more on small screens.
const ports = [
  { name: "Saldanha Bay", x: 62, y: 168, label: "left-[14%] top-[56%]" },
  { name: "Cape Town", x: 86, y: 234, label: "left-[19%] top-[84%]" },
  { name: "Ngqura", x: 300, y: 222, label: "left-[60%] top-[80%]" },
  { name: "Durban", x: 408, y: 170, label: "left-[66%] top-[50%]" },
  { name: "Richards Bay", x: 446, y: 132, label: "left-[61%] top-[36%]", highlight: true },
];

const facts = [
  { value: "2012", label: "Established" },
  { value: "43 yrs", label: "At sea and ashore" },
  { value: "5 ports", label: "South Africa" },
];

export function PortMap() {
  return (
    <div className="min-w-0 overflow-hidden rounded-auk-md bg-ink text-sky-50 shadow-auk">
      <div className="flex justify-between gap-4 border-b border-ink-2 px-4 py-3 text-xs font-semibold text-sky">
        <span>AUK home ports</span>
        <span>South Africa</span>
      </div>
      <div
        className="relative"
        role="img"
        aria-label="Schematic of five South African ports: Saldanha Bay, Cape Town, Ngqura, Durban and Richards Bay"
      >
        <svg viewBox="0 0 520 270" className="block h-auto w-full" aria-hidden="true">
          <path
            d="M0 40C60 52 120 30 190 58C250 82 300 70 370 92C430 110 480 100 520 120V0H0Z"
            className="fill-ink-2"
          />
          <path
            d="M60 232C150 222 230 238 330 214C410 196 470 150 505 96"
            fill="none"
            strokeWidth="2"
            strokeDasharray="6 7"
            className="stroke-sea"
          />
          {ports.map((p) => (
            <circle key={p.name} cx={p.x} cy={p.y} r="6" className={p.highlight ? "fill-oxblood-3" : "fill-surface"} />
          ))}
        </svg>
        {ports.map((p) => (
          <span key={p.name} className={`absolute whitespace-nowrap text-xs font-semibold ${p.label}`}>
            {p.name}
          </span>
        ))}
      </div>
      <p className="px-4 pb-3 text-xs text-sky">
        Schematic, not to scale. Reach extends across Africa and the Indian Ocean.
      </p>
      <dl className="grid grid-cols-3 border-t border-ink-2">
        {facts.map((f) => (
          <div key={f.label} className="flex flex-col-reverse justify-end px-4 py-3 text-sm">
            <dt>{f.label}</dt>
            <dd className="text-xl font-bold">{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
