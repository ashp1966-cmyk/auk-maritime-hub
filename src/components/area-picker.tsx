"use client";

import { useState } from "react";
import { allPorts, countries, countryKey, normaliseCountry, normalisePort, portKey } from "@/lib/ports";

const portsOf = (country: string) => allPorts.filter((p) => p.country === country).map((p) => p.name);

// Pick countries on the left; the register's ports for the chosen countries appear on the right.
// Entries from the earlier free-text form that are not in the register stay visible and can be removed.
export function AreaPicker({ defaultCountries, defaultPorts }: { defaultCountries: string[]; defaultPorts: string[] }) {
  const [chosenCountries, setCountries] = useState(() => defaultCountries.map(normaliseCountry));
  const [chosenPorts, setPorts] = useState(() => defaultPorts.map(normalisePort));

  const hasCountry = (name: string) => chosenCountries.some((c) => countryKey(c) === countryKey(name));
  const hasPort = (name: string) => chosenPorts.some((p) => portKey(p) === portKey(name));
  const registerCountries = new Set(countries.map((c) => countryKey(c.name)));
  const registerPorts = new Set(allPorts.map((p) => portKey(p.name)));
  const extraCountries = chosenCountries.filter((c) => !registerCountries.has(countryKey(c)));
  const extraPorts = chosenPorts.filter((p) => !registerPorts.has(portKey(p)));

  function toggleCountry(name: string) {
    if (hasCountry(name)) {
      setCountries(chosenCountries.filter((c) => countryKey(c) !== countryKey(name)));
      const own = new Set(portsOf(name).map(portKey));
      setPorts(chosenPorts.filter((p) => !own.has(portKey(p))));
    } else {
      setCountries([...chosenCountries, name]);
    }
  }

  function togglePort(name: string) {
    setPorts(hasPort(name) ? chosenPorts.filter((p) => portKey(p) !== portKey(name)) : [...chosenPorts, name]);
  }

  function allOf(country: string) {
    const own = portsOf(country);
    const everyOne = own.every(hasPort);
    const rest = chosenPorts.filter((p) => !own.some((o) => portKey(o) === portKey(p)));
    setPorts(everyOne ? rest : [...rest, ...own]);
  }

  const box = "grid max-h-72 content-start gap-1 overflow-y-auto rounded-auk-sm border border-border p-3";
  return (
    <div className="grid gap-4">
      <input type="hidden" name="countries" value={chosenCountries.join(", ")} />
      <input type="hidden" name="ports" value={chosenPorts.join(", ")} />
      <div className="grid gap-4 md:grid-cols-2">
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-semibold">Countries you serve ({chosenCountries.length})</legend>
          <div className={box}>
            {countries.map((c) => (
              <label key={c.code} className="flex items-center gap-2">
                <input type="checkbox" checked={hasCountry(c.name)} onChange={() => toggleCountry(c.name)} />
                {c.name}
              </label>
            ))}
            {extraCountries.map((c) => (
              <label key={c} className="flex items-center gap-2">
                <input type="checkbox" checked onChange={() => toggleCountry(c)} />
                {c} <span className="text-xs text-text-2">(not in register)</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-semibold">Ports you serve ({chosenPorts.length})</legend>
          <div className={box}>
            {chosenCountries.filter((c) => portsOf(c).length).length === 0 && (
              <p className="text-sm text-text-2">Choose a country to see its ports.</p>
            )}
            {chosenCountries
              .filter((c) => portsOf(c).length)
              .map((c) => {
                const name = countries.find((x) => countryKey(x.name) === countryKey(c))?.name ?? c;
                return (
                  <div key={name} className="grid gap-1 pb-2">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      {name}
                      <button type="button" onClick={() => allOf(name)} className="cursor-pointer text-sea underline">
                        {portsOf(name).every(hasPort) ? "Clear all" : "Select all"}
                      </button>
                    </div>
                    {portsOf(name).map((p) => (
                      <label key={p} className="ml-3 flex items-center gap-2">
                        <input type="checkbox" checked={hasPort(p)} onChange={() => togglePort(p)} />
                        {p}
                      </label>
                    ))}
                  </div>
                );
              })}
            {extraPorts.map((p) => (
              <label key={p} className="flex items-center gap-2">
                <input type="checkbox" checked onChange={() => togglePort(p)} />
                {p} <span className="text-xs text-text-2">(not in register)</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
