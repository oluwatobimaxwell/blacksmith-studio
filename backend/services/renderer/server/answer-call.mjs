import { requestBody } from './request-body.mjs'

/** One call, checked for the shared token: the JSON `work` answers with its body, or a failure logged under `name`. */
export async function answer(req, res, token, name, work) {
  if (!token || req.headers.authorization !== `Bearer ${token}`) return res.writeHead(401).end()
  try {
    const out = await work(await requestBody(req))
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out))
  } catch (error) {
    console.error(`${name} failed`, error)
    res.writeHead(error.status ?? 500, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'failed' }))
  }
}
