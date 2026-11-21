export function demoEnabled() {
  return process.env.PORTFOLIO_DEMO === "true";
}

export function previewEnabled() {
  return demoEnabled() || (process.env.PREVIEW_CONTENT === "true" && process.env.VERCEL_ENV !== "production");
}
