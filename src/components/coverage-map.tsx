import { allPorts, countryCount, portCount } from "@/lib/ports";
import { bounds, height, shapes, width } from "./africa-geometry";

// The same Mercator projection the geometry was generated with.
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + radians(lat) / 2));
const scale = width / radians(bounds.east - bounds.west);
const x = (lon: number) => scale * radians(lon - bounds.west);
const y = (lat: number) => scale * (mercator(bounds.north) - mercator(lat));

const covered = new Set(allPorts.map((p) => p.code));

export function CoverageMap() {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block h-auto w-full bg-surface"
      role="img"
      aria-labelledby="coverage-map-title"
      aria-describedby="coverage-map-description"
    >
      <title id="coverage-map-title">Map of AUK port coverage in Africa and the western Indian Ocean</title>
      <desc id="coverage-map-description">
        {`${countryCount} countries are shaded and ${portCount} ports are marked. The ports are listed by region below the map.`}
      </desc>
      {shapes.map((shape, index) => (
        <path
          key={index}
          d={shape.d}
          strokeWidth="1"
          className={shape.code && covered.has(shape.code) ? "fill-sea stroke-surface" : "fill-border stroke-text-2"}
        />
      ))}
      {allPorts.map((p) => (
        <circle key={p.name} cx={x(p.lon)} cy={y(p.lat)} r="7" strokeWidth="3" className="fill-surface stroke-ink">
          <title>{`${p.name}, ${p.country}`}</title>
        </circle>
      ))}
    </svg>
  );
}
