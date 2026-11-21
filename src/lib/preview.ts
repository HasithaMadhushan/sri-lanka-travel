export function previewEnabled() {
  return process.env.PREVIEW_CONTENT === "true" && process.env.VERCEL_ENV !== "production";
}
