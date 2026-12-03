// Only a path on this site is followed after accepting.
export function safeNext(value: unknown) {
  return typeof value === "string" && /^\/(?![/\\])[^\\]*$/.test(value) && !value.startsWith("/accept")
    ? value
    : "/dashboard";
}
