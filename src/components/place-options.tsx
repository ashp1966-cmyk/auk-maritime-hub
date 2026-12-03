import { allPorts, countries } from "@/lib/ports";

// Suggestions only: country and port stay free text. Use once per page.
export function PlaceOptions() {
  return (
    <>
      <datalist id="country-options">
        {countries.map((c) => (
          <option key={c.code} value={c.name} />
        ))}
      </datalist>
      <datalist id="port-options">
        {allPorts.map((p) => (
          <option key={p.name} value={p.name} />
        ))}
      </datalist>
    </>
  );
}
