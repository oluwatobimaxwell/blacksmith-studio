/**
 * The studios this page answers: the origin the agent was loaded from, which is the studio's own, and any listed in
 * the script tag's `data-allow-origin`, space-separated, for a studio served elsewhere (a local dev server, say).
 */
export function allowedOrigins(script: HTMLScriptElement | null): Set<string> {
  const origins = new Set<string>()
  if (script?.src) origins.add(new URL(script.src).origin)
  for (const extra of script?.dataset.allowOrigin?.split(/\s+/) ?? []) {
    if (extra) origins.add(extra.replace(/\/+$/, ''))
  }
  return origins
}
