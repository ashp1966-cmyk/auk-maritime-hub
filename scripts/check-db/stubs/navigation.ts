export const redirect = (to: string) => {
  throw Object.assign(new Error("redirect"), { to });
};
