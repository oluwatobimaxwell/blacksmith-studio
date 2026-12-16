import { snipScriptTag } from '@/features/studio/design/utils/snip-setup'

/** A page's HTML as it runs in its editor: with our snip script, served by the studio at `origin`, so an element on it
 *  can be picked. Only what is shown carries it; what is saved never does. */
export function withSnipAgent(html: string, origin: string): string {
  const tag = snipScriptTag(origin)
  const bodyEnd = html.search(/<\/body\s*>/i)
  return bodyEnd === -1 ? `${html}${tag}` : `${html.slice(0, bodyEnd)}${tag}${html.slice(bodyEnd)}`
}
