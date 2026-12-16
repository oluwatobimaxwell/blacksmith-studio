/** Letting a test environment be shown in the studio's frame. Only a response header can: browsers ignore
 *  `frame-ancestors` and `X-Frame-Options` set in the page's HTML. */

/** The policy that lets the studio at `origin` frame the site, its own pages still able to. */
function policy(origin: string): string {
  return `frame-ancestors 'self' ${origin}`
}

/** The header itself, for a setup not listed. */
function frameAncestorsHeader(origin: string): string {
  return `Content-Security-Policy: ${policy(origin)}`
}

export interface FrameAllowSnippet {
  value: string
  label: string
  /** Where it goes, in a few words. */
  where: string
  code: string
}

/** The same header for each common setup, each taking away `X-Frame-Options` where the setup can. */
export function frameAllowSnippets(origin: string): FrameAllowSnippet[] {
  const value = policy(origin)
  return [
    {
      value: 'nginx',
      label: 'Nginx',
      where: 'In the site’s server block',
      code: `proxy_hide_header X-Frame-Options;\nadd_header Content-Security-Policy "${value}" always;`,
    },
    {
      value: 'caddy',
      label: 'Caddy',
      where: 'In the site’s block of the Caddyfile',
      code: `header {\n\t-X-Frame-Options\n\tContent-Security-Policy "${value}"\n}`,
    },
    {
      value: 'apache',
      label: 'Apache',
      where: 'In the virtual host or .htaccess',
      code: `Header always unset X-Frame-Options\nHeader always set Content-Security-Policy "${value}"`,
    },
    {
      value: 'express',
      label: 'Express / Node',
      where: 'Before the routes',
      code: `app.use((req, res, next) => {\n  res.removeHeader('X-Frame-Options')\n  res.setHeader('Content-Security-Policy', "${value}")\n  next()\n})`,
    },
    {
      value: 'vite',
      label: 'React with Vite',
      where: 'In vite.config.js, for its dev and preview servers',
      code: `export default defineConfig({\n  server: { headers: { 'Content-Security-Policy': "${value}" } },\n  preview: { headers: { 'Content-Security-Policy': "${value}" } },\n})`,
    },
    {
      value: 'next',
      label: 'Next.js',
      where: 'In next.config.js',
      code: `module.exports = {\n  async headers() {\n    return [{\n      source: '/:path*',\n      headers: [{ key: 'Content-Security-Policy', value: "${value}" }],\n    }]\n  },\n}`,
    },
    {
      value: 'django',
      label: 'Django',
      where: 'In settings.py, with django-csp installed',
      code: `# Take django.middleware.clickjacking.XFrameOptionsMiddleware out of MIDDLEWARE, then:\nCONTENT_SECURITY_POLICY = {\n    'DIRECTIVES': {'frame-ancestors': ["'self'", '${origin}']},\n}`,
    },
    {
      value: 'vercel',
      label: 'Vercel',
      where: 'In vercel.json',
      code: `{\n  "headers": [{\n    "source": "/(.*)",\n    "headers": [{ "key": "Content-Security-Policy", "value": "${value}" }]\n  }]\n}`,
    },
    {
      value: 'netlify',
      label: 'Netlify',
      where: 'In the _headers file',
      code: `/*\n  Content-Security-Policy: ${value}`,
    },
    { value: 'other', label: 'Something else', where: 'Sent with every page', code: frameAncestorsHeader(origin) },
  ]
}

/** A prompt for the team's coding agent, to make the site's server let the studio at `origin` frame it, and check it. */
export function frameAllowPrompt(origin: string, address: string): string {
  return [
    `Make this site's test environment (${address}) allow being shown in an iframe on ${origin}, our design review tool.`,
    '',
    'Do this in whatever serves the site (the web server, hosting config or framework), not in the HTML:',
    `1. Send this response header with every page: Content-Security-Policy: ${policy(origin)}`,
    '   If a Content-Security-Policy header is already sent, add the frame-ancestors directive to it rather than sending a second header.',
    '2. Stop sending the X-Frame-Options header. It says DENY or SAMEORIGIN now, and it blocks the frame.',
    '',
    'Rules:',
    '- A <meta http-equiv="Content-Security-Policy"> tag does not work: browsers ignore frame-ancestors there. It has to be a response header.',
    '- Only the test environment. Production should keep refusing to be framed.',
    `- Keep 'self', so the site can still frame its own pages.`,
    '',
    'When done, say which file changed and what has to be deployed for it to take effect. It only shows once that is ' +
      'live, so do not wait on it. After the deploy, this checks it:',
    `curl -sI ${address}  (shows Content-Security-Policy with frame-ancestors, and no X-Frame-Options)`,
  ].join('\n')
}
