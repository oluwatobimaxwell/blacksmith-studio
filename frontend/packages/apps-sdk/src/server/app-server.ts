import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { STUDIO_API } from '../api/generated/latest.js'
import { rpcMessageOf } from '../protocol/rpc.js'
import type { AppEvent } from './app-event.js'
import type { AppRoute } from './app-route.js'
import { AppRoutes } from './app-routes.js'
import type { AppTool } from './app-tool.js'
import { StudioBackend } from './studio-backend.js'
import { CallSignature } from './call-signature.js'
import { StudioRequest } from './studio-request.js'
import { RouteRefusal } from './route-refusal.js'
import {
  appToolsOf,
  BodyTooLarge,
  failureAnswer,
  jsonOf,
  mcpAnswer,
  readBody,
  sendJson,
  type AppTools,
} from './utils/index.js'

export interface AppServerOptions {
  /** The API date the manifest names, as `studioApi`; by default the one this SDK's typed calls speak. */
  studioApi?: string
  /** The tools the manifest lists, which Studio calls for the agent or a screen. */
  tools?: AppTool[]
  /** Each event Studio sends; until it settles, Studio is not told the event arrived. A throw has it sent again. */
  onEvent?: (event: AppEvent, backend: StudioBackend) => unknown
  /** The app's own routes, which its screens call through `studio.server`: one per file, in `server/routes/`. */
  routes?: AppRoute[]
  /** Every request no route answers: a screen's call to `server/<path>`. */
  handle?: (request: StudioRequest, response: ServerResponse, backend: StudioBackend) => unknown
  /** Defaults to the one Studio's environment gives. */
  backend?: StudioBackend
  /** The key Studio signs its calls with; by default the one Studio's environment gives, as `STUDIO_CALL_KEY`. */
  callKey?: string
}

/** An app's backend, as Studio runs it: Studio's tool calls come to `/studio/mcp` and its events to
 *  `/studio/events`; everything else goes to the route it matches, or to `handle`, with who asked. Every request is
 *  first checked for Studio's signature, with the backend's own key: one Studio did not send is refused, and so is
 *  every one when the backend was started without its key. */
export class AppServer {
  static readonly MCP_PATH = '/studio/mcp'
  static readonly EVENTS_PATH = '/studio/events'

  readonly backend: StudioBackend
  private readonly tools: AppTools
  private readonly routes: AppRoutes
  private readonly callKey: string

  constructor(private readonly options: AppServerOptions) {
    this.backend = options.backend ?? StudioBackend.fromEnv(options.studioApi ?? STUDIO_API)
    this.tools = appToolsOf(options.tools ?? [])
    this.routes = new AppRoutes(options.routes ?? [])
    this.callKey = options.callKey ?? process.env.STUDIO_CALL_KEY ?? ''
  }

  /** Starts listening on the port Studio gives in PORT, on the host in HOST: every interface by default, which
   *  Studio's network reaches; `blacksmith-apps dev` gives 127.0.0.1. */
  listen(port = Number(process.env.PORT ?? 8080), host = process.env.HOST || undefined): Server {
    return createServer(this.handler).listen(port, host)
  }

  /** The Node request handler, for a server of the app's own. */
  readonly handler = (incoming: IncomingMessage, response: ServerResponse) => {
    this.answer(incoming, response).catch((error) => {
      const { status, detail } = failureAnswer(error)
      if (!(error instanceof RouteRefusal)) console.error(error)
      if (!response.headersSent) sendJson(response, status, { detail })
    })
  }

  private async answer(incoming: IncomingMessage, response: ServerResponse) {
    if (!this.callKey) return sendJson(response, 401, { detail: 'This backend was started without its key.' })
    let body: Buffer
    try {
      body = await readBody(incoming)
    } catch (error) {
      if (error instanceof BodyTooLarge) return sendJson(response, 413, { detail: error.message })
      throw error
    }
    const { call, signature } = CallSignature.of(incoming, body)
    if (!CallSignature.passes(this.callKey, call, signature)) {
      return sendJson(response, 401, { detail: 'Only Studio calls this backend.' })
    }
    const path = new URL(incoming.url ?? '/', 'http://app').pathname
    if (incoming.method === 'POST' && path === AppServer.EVENTS_PATH) return this.event(body, response)
    const request = StudioRequest.of(incoming, path, body, this.backend)
    if (!request) return sendJson(response, 401, { detail: 'Only Studio calls this backend.' })
    if (incoming.method === 'POST' && path === AppServer.MCP_PATH) return this.mcp(request, response)
    if (await this.routes.answer(request, response)) return
    if (!this.options.handle) return sendJson(response, 404, { detail: 'The app has no such page.' })
    await this.options.handle(request, response, this.backend)
  }

  private async mcp(request: StudioRequest, response: ServerResponse) {
    const message = rpcMessageOf(request.json())
    if (!message) return sendJson(response, 400, { detail: 'Not a JSON-RPC message.' })
    sendJson(response, 200, await mcpAnswer(message, this.tools, request))
  }

  private async event(body: Buffer, response: ServerResponse) {
    const event = jsonOf(body) as AppEvent
    await this.options.onEvent?.(event, this.backend)
    sendJson(response, 200, { ok: true })
  }
}
