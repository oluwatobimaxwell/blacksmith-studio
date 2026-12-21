/** Putting the snip script on a test environment, so the Design page can pick elements on it and snip it straight
 *  from the page rather than by sharing the tab. The studio serves the script itself, at `/snip.js`. */

/** Where the studio at `origin` serves the script. */
export function snipScriptUrl(origin: string): string {
  return `${origin}/snip.js`
}

/** The tag a test environment's pages load, from the studio at `origin`. */
export function snipScriptTag(origin: string): string {
  return `<script src="${snipScriptUrl(origin)}" async></script>`
}

/** The same tag answering a studio served from somewhere else too, such as one on a developer's machine. */
export function snipScriptTagAllowing(origin: string, otherOrigin: string): string {
  return `<script src="${snipScriptUrl(origin)}" data-allow-origin="${otherOrigin}" async></script>`
}

/** What the teammate is asked, or a coding agent is given, to put the script on the test environment and check it. */
export function snipSetupPrompt(origin: string, address: string): string {
  return [
    `Add our design review script to this site's test environment (${address}), so our design review tool at ${origin} can pick elements on its pages and take screenshots of them.`,
    '',
    `1. Load this on every page of the test environment, once, in the HTML head or wherever the app adds its own scripts: ${snipScriptTag(origin)}`,
    '   In a single-page app, put it in the HTML shell (index.html, or the root layout), not in a component that mounts more than once.',
    '2. Only for the test environment. Production should not load it: gate it on the environment the build or the server already knows.',
    '3. If the site sends a Content-Security-Policy header, allow the script: add the origin above to its script-src.',
    '',
    'The script does nothing unless the page is shown inside our tool, and only answers that tool.',
    '',
    'When done, say which file changed and what has to be deployed for it to take effect. Once it is live, opening the ' +
      'page in the tool shows Pick and Snip on its bar.',
  ].join('\n')
}
