import { allPorts, countryCount, portCount, regions } from "@/lib/ports";
import { CoverageMap } from "./coverage-map";
import { card, wrap } from "./ui";

export function PortCoverage() {
  return (
    <section id="coverage" className="py-12">
      <div className={`${wrap} grid gap-6`}>
        <div className="grid max-w-2xl gap-2">
          <span className="text-xs font-semibold text-oxblood">Port coverage</span>
          <h2 className="text-xl font-bold text-ink">Ports across Africa and the Indian Ocean</h2>
          <p className="text-text-2">
            {portCount} ports in {countryCount} countries on the AUK register.
          </p>
        </div>
        <figure className={`${card} mx-auto w-full max-w-3xl p-3`}>
          <CoverageMap />
          <figcaption className="pt-2 text-sm text-text-2">
            Shaded countries have ports on the register, shown as dots. All ports are listed below.
          </figcaption>
        </figure>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {regions.map((region) => (
            <div key={region} className="min-w-0">
              <h3 className="mb-2 border-b border-border pb-2 font-bold text-ink">{region}</h3>
              <ul className="grid gap-1 text-sm">
                {allPorts
                  .filter((p) => p.region === region)
                  .map((p) => (
                    <li key={p.name} className="flex gap-3">
                      <span className="w-6 shrink-0 font-semibold text-text-2">{p.code}</span>
                      {p.name}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
