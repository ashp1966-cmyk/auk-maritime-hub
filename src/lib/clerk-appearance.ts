// Clerk theme mapped to the AUK brand tokens defined in globals.css.
// Kit hairline and focus ring for fields; Clerk draws its own much fainter ones.
const field = {
  border: "1px solid var(--auk-border) !important",
  boxShadow: "none !important",
  "&:focus-visible": { outline: "3px solid var(--auk-sea)", outlineOffset: "2px" },
};

export const clerkAppearance = {
  variables: {
    colorPrimary: "var(--auk-oxblood)",
    colorPrimaryForeground: "var(--auk-surface)",
    colorForeground: "var(--auk-text)",
    colorMutedForeground: "var(--auk-text-2)",
    colorMuted: "var(--auk-sky-50)",
    colorBackground: "var(--auk-surface)",
    colorInput: "var(--auk-surface)",
    colorInputForeground: "var(--auk-text)",
    colorBorder: "var(--auk-border)",
    colorNeutral: "var(--auk-ink)",
    colorRing: "var(--auk-sea)",
    colorShadow: "var(--auk-ink)",
    colorSuccess: "var(--auk-success)",
    colorWarning: "var(--auk-warning)",
    colorDanger: "var(--auk-danger)",
    borderRadius: "var(--auk-radius-sm)",
    fontFamily: "var(--font-sans)",
    fontFamilyButtons: "var(--font-sans)",
  },
  elements: {
    cardBox: {
      border: "1px solid var(--auk-border)",
      borderRadius: "var(--auk-radius-md)",
      boxShadow: "var(--auk-shadow)",
    },
    formFieldInput: field,
    socialButtonsBlockButton: field,
  },
};
