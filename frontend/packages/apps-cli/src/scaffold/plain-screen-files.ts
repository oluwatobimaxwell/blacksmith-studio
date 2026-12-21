/** A new plain app's tab: the page, its entry, and what it shows in a file of its own. */
export function plainScreenFiles(name: string): Record<string, string> {
  return {
    'ui/tab/index.html': `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
  </head>
  <body>
    <h1>${name}</h1>
    <p id="status">Waiting for Studio…</p>
    <script type="module" src="main.js"></script>
  </body>
</html>
`,
    'ui/tab/main.js': `import { StudioScreen } from '@blacksmith/apps-sdk/screen'
import { showTicketSummary } from '../views/show-ticket-summary.js'

const studio = await StudioScreen.connect()
showTicketSummary(document.getElementById('status'), await studio.server.get('ticket-summary'))
`,
    'ui/views/show-ticket-summary.js': `/** The project's open tickets, said in the element given. */
export function showTicketSummary(element, summary) {
  element.textContent = \`This project has \${summary.open} open tickets.\`
}
`,
  }
}
