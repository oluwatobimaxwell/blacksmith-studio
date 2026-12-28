import { createServer, request as httpRequest } from 'node:http'
import { connect } from 'node:net'
import { splitHost } from './split-host.mjs'

/** Set on the answer when nothing listens where the page asked in the sandbox: the code, such as ECONNREFUSED. */
export const UNREACHABLE = 'x-box-unreachable'

/** Hosts an app running in a sandbox calls itself by. */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1'])

/** A proxy, for one browse, that sends what the page asks of `localhost` on to the sandbox `box` and refuses the rest:
 *  an app started there loads as it would on the agent's own machine, its calls to its API on another port, its
 *  redirects and its live reload included, and the page reaches no other box. Each request keeps the host the page
 *  named, so a dev server that only answers `localhost` still does. Its address goes to the browser context's proxy. */
export async function boxProxy(box) {
  const server = createServer((req, res) => {
    const asked = URL.canParse(req.url) ? new URL(req.url) : null
    if (!asked || !LOCAL_HOSTS.has(asked.hostname)) return res.writeHead(403).end('Only the sandbox can be opened.')
    const out = httpRequest(
      {
        host: box,
        port: asked.port || 80,
        method: req.method,
        path: asked.pathname + asked.search,
        headers: req.headers,
      },
      (answer) => {
        res.writeHead(answer.statusCode ?? 502, answer.headers)
        answer.pipe(res)
      },
    )
    out.on('error', (error) => res.writeHead(502, { [UNREACHABLE]: error.code ?? 'unreachable' }).end())
    req.pipe(out)
  })
  server.on('connect', (req, client, head) => {
    const [host, port] = splitHost(req.url ?? '')
    if (!LOCAL_HOSTS.has(host)) return client.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    const upstream = connect(Number(port) || 80, box, () => {
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
      upstream.write(head)
      upstream.pipe(client)
      client.pipe(upstream)
    })
    upstream.on('error', () => client.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'))
    client.on('error', () => upstream.destroy())
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return {
    proxy: { server: `http://127.0.0.1:${server.address().port}`, bypass: '<-loopback>' },
    close: () => new Promise((done) => server.close(done)),
  }
}
