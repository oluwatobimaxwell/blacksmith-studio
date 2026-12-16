/** Thin, rounded scrollbars that fade into the page, light or dark, as the app's own are. First in the page, so its own
 *  styles still win. */
const SLEEK_SCROLLBARS = `<style>
html, * { scrollbar-width: thin; scrollbar-color: rgba(128, 128, 128, 0.45) transparent; }
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(128, 128, 128, 0.45); border-radius: 999px; border: 2px solid transparent; background-clip: content-box; }
::-webkit-scrollbar-thumb:hover { background-color: rgba(128, 128, 128, 0.7); }
</style>`

/** A page's HTML as it runs in its editor, with sleek scrollbars. Only what is shown carries them; what is saved never
 *  does. */
export function withSleekScrollbars(html: string): string {
  const headStart = /<head[^>]*>/i.exec(html)
  if (!headStart) return `${SLEEK_SCROLLBARS}${html}`
  const at = headStart.index + headStart[0].length
  return `${html.slice(0, at)}${SLEEK_SCROLLBARS}${html.slice(at)}`
}
