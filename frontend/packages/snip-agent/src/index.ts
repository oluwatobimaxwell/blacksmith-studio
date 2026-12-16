import { startSnipAgent } from './agent'
import { allowedOrigins } from './allowed-origins'

/**
 * The script a test environment loads: `<script src="https://<studio>/snip.js" async></script>`. It starts only
 * inside a frame, once per page, and lets the studio framing it snip what the reviewer sees without sharing the tab.
 */
const page = window as Window & { __blacksmithSnip?: true }
if (page.parent !== page && !page.__blacksmithSnip) {
  page.__blacksmithSnip = true
  startSnipAgent({ page, allowed: allowedOrigins(document.currentScript as HTMLScriptElement | null) })
}
