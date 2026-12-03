// The AUK port register. Reference data: edit here, there is no database table.
// Coordinates are the owner's degrees and minutes, converted to decimal degrees.
export const regions = [
  "West and Central Africa",
  "Southern Africa",
  "East Africa",
  "Indian Ocean islands",
] as const;
export type Region = (typeof regions)[number];
export type Port = { code: string; country: string; name: string; region: Region; lat: number; lon: number };

const port = (region: Region, code: string, country: string, name: string, lat: number, lon: number): Port => ({
  region,
  code,
  country,
  name,
  lat,
  lon,
});

export const allPorts: Port[] = [
  port("West and Central Africa", "SN", "Senegal", "Dakar", 14.6667, -17.4333),
  port("West and Central Africa", "LR", "Liberia", "Monrovia", 6.3333, -10.8),
  port("West and Central Africa", "CI", "Côte d'Ivoire", "Abidjan", 5.2833, -4.0167),
  port("West and Central Africa", "CI", "Côte d'Ivoire", "San Pédro", 4.75, -6.6333),
  port("West and Central Africa", "GH", "Ghana", "Takoradi", 4.8833, -1.75),
  port("West and Central Africa", "GH", "Ghana", "Tema", 5.6333, 0.0167),
  port("West and Central Africa", "TG", "Togo", "Lomé", 6.1333, 1.2833),
  port("West and Central Africa", "CG", "Congo", "Pointe-Noire", -4.7833, 11.85),
  port("Southern Africa", "NA", "Namibia", "Walvis Bay", -22.95, 14.5),
  port("Southern Africa", "NA", "Namibia", "Lüderitz", -26.65, 15.15),
  port("Southern Africa", "ZA", "South Africa", "Saldanha Bay", -33.0167, 17.95),
  port("Southern Africa", "ZA", "South Africa", "Cape Town", -33.9, 18.4333),
  port("Southern Africa", "ZA", "South Africa", "Ngqura (Coega)", -33.8, 25.6833),
  port("Southern Africa", "ZA", "South Africa", "Durban", -29.8833, 31.0167),
  port("Southern Africa", "ZA", "South Africa", "Richards Bay", -28.8, 32.05),
  // CONFIRM WITH OWNER: not on the original register.
  port("Southern Africa", "ZA", "South Africa", "Gqeberha (Port Elizabeth)", -33.9667, 25.6167),
  port("East Africa", "KE", "Kenya", "Mombasa", -4.05, 39.6667),
  port("East Africa", "KE", "Kenya", "Lamu", -2.2667, 40.9),
  port("East Africa", "TZ", "Tanzania", "Tanga", -5.0667, 39.1),
  port("East Africa", "TZ", "Tanzania", "Zanzibar", -6.1667, 39.1833),
  port("East Africa", "TZ", "Tanzania", "Dar es Salaam", -6.8167, 39.2833),
  port("East Africa", "TZ", "Tanzania", "Mtwara", -10.2667, 40.1833),
  port("Indian Ocean islands", "MG", "Madagascar", "Mahajanga", -15.7167, 46.3167),
  port("Indian Ocean islands", "MG", "Madagascar", "Toamasina", -18.15, 49.4167),
  port("Indian Ocean islands", "MU", "Mauritius", "Port Louis", -20.1667, 57.5),
  port("Indian Ocean islands", "SC", "Seychelles", "Victoria", -4.6167, 55.45),
];

export const countries = [...new Map(allPorts.map((p) => [p.code, { code: p.code, name: p.country }])).values()];
export const portCount = allPorts.length;
export const countryCount = countries.length;

// Compares text ignoring case, accents, apostrophe style and extra spaces.
export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const countryNames = new Map(countries.map((c) => [fold(c.name), c.name]));
// "Ngqura (Coega)" is also found as "Ngqura" or "Coega".
const portNames = new Map(
  allPorts.flatMap((p) =>
    [p.name, ...p.name.split(/[()]/)].filter((alias) => alias.trim()).map((alias) => [fold(alias), p.name] as const),
  ),
);

// The register's spelling, or undefined when the text matches nothing in it.
export const knownCountry = (text: string) => countryNames.get(fold(text));
export const knownPort = (text: string) => portNames.get(fold(text));

// What to store: the register's spelling, otherwise the trimmed text as typed.
export const normaliseCountry = (text: string) => knownCountry(text) ?? text.trim();
export const normalisePort = (text: string) => knownPort(text) ?? text.trim();

// Two values with the same key are the same place.
export const countryKey = (text: string) => fold(normaliseCountry(text));
export const portKey = (text: string) => fold(normalisePort(text));
