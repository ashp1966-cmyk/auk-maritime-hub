import { countryCount, portCount } from "@/lib/ports";

// Labels are HTML, not SVG text, so they stay at 12px or more on small screens.
const ports = [
  { name: "Saldanha Bay", x: 80, y: 168 },
  { name: "Cape Town", x: 100, y: 230 },
  { name: "Ngqura", x: 300, y: 222 },
  { name: "Durban", x: 388, y: 176 },
  { name: "Richards Bay", x: 440, y: 132, highlight: true },
];

const facts = [
  { value: "2012", label: "Established" },
  { value: "43 yrs", label: "At sea and ashore" },
  { value: `${portCount} ports`, label: `${countryCount} countries` },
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
        aria-label={`Schematic of AUK home ports in South Africa: ${ports.map((p) => p.name).join(", ")}`}
      >
        <svg viewBox="0 0 520 270" className="block h-auto w-full" aria-hidden="true">
          <path
            d="M0 40C60 52 120 30 190 58C250 82 300 70 370 92C430 110 480 100 520 120V0H0Z"
            className="fill-ink-2"
          />
          <path
            d="M60 232C150 222 230 238 330 214C410 196 480 170 520 140"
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
          <span
            key={p.name}
            className="absolute -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap text-xs font-semibold"
            style={{ left: `${(p.x / 520) * 100}%`, top: `${(p.y / 270) * 100}%` }}
          >
            {p.name}
          </span>
        ))}
      </div>
      <p className="px-4 pb-3 text-xs text-sky">
        AUK home ports in South Africa, with reach across Africa and the Indian Ocean. Schematic, not to scale.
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
