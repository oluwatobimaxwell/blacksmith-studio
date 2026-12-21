// Starts an outside app's backend: asks Studio which code this installation runs, fetches it, and runs its entry on
// PORT. The secret comes from the launcher as SIDECAR_TOKEN and reaches the app as STUDIO_APP_TOKEN, for its storage;
// the key Studio signs its calls with comes back with the code, and reaches the app as STUDIO_CALL_KEY.
// The starter fetches the code through the sandboxes' egress proxy; the app reaches outside only through the apps'
// proxy (APP_EGRESS_PROXY), signed in with the same secret, which lets it reach only the hosts its manifest lists.
import { execFileSync, spawn } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'

const STUDIO_URL = process.env.STUDIO_URL ?? ''
const SECRET = process.env.SIDECAR_TOKEN ?? ''
const HOME = '/srv/app'
const BUNDLE = '/tmp/bundle.zip'

const fail = (message) => {
  console.error(`app-server: ${message}`)
  process.exit(1)
}

if (!STUDIO_URL || !SECRET) fail('started without STUDIO_URL or its secret')

// curl rather than fetch: it follows HTTPS_PROXY and NO_PROXY, so Studio is reached directly and the bucket through
// the egress proxy.
const curl = (...args) => execFileSync('curl', ['--fail', '--silent', '--show-error', '--max-time', '120', ...args])

let boot
try {
  boot = JSON.parse(curl('-H', `Authorization: AppBackend ${SECRET}`, `${STUDIO_URL}/api/apps/backend/boot/`).toString())
} catch (error) {
  fail(`could not ask Studio for its code: ${error.message}`)
}

try {
  curl('--output', BUNDLE, boot.bundle_url)
  execFileSync('unzip', ['-q', '-o', BUNDLE, 'server/*', '-d', HOME])
} catch (error) {
  fail(`could not fetch its code: ${error.message}`)
} finally {
  rmSync(BUNDLE, { force: true })
}

if (!boot.call_key) fail('Studio gave no key to check its calls with')

const env = { ...process.env, STUDIO_APP_TOKEN: SECRET, STUDIO_CALL_KEY: boot.call_key }
delete env.SIDECAR_TOKEN
delete env.APP_EGRESS_PROXY
for (const name of ['HTTPS_PROXY', 'HTTP_PROXY', 'https_proxy', 'http_proxy']) delete env[name]
if (process.env.APP_EGRESS_PROXY) {
  // The secret is the backend's id and a secret, split at the first dash, as the proxy's user and password.
  const at = SECRET.indexOf('-')
  const proxy = new URL(process.env.APP_EGRESS_PROXY)
  proxy.username = SECRET.slice(0, at)
  proxy.password = SECRET.slice(at + 1)
  for (const name of ['HTTPS_PROXY', 'HTTP_PROXY']) env[name] = env[name.toLowerCase()] = proxy.href
}
const app = spawn('node', [join(HOME, boot.entry)], { cwd: HOME, env, stdio: 'inherit' })
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => app.kill(signal))
app.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)))
