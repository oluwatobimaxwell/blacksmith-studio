import { ApiCalls } from '../api/api-calls.js'
import type { StudioCalls } from '../api/studio-calls.js'
import type { ToolCall } from '../protocol/bridge-calls.js'
import { BRIDGE_PROTOCOL, BridgeMethod } from '../protocol/bridge-method.js'
import type { HostCapabilities, HostContext, HostInitialized } from '../protocol/host-context.js'
import type { ToolResult } from '../protocol/tool-result.js'
import { bridgeTransport } from './bridge-transport.js'
import { RpcChannel, type BridgeWindows } from './rpc-channel.js'
import { loadPickScript } from './load-pick-script.js'
import { OverlayWatch } from './overlay-watch.js'
import { screenErrorOf } from '../protocol/app-screen-error.js'
import { ServerCalls } from './server-calls.js'

// Its typed calls (`getTickets` and the rest) are given to each screen in its constructor.
export interface StudioScreen<State = unknown> extends StudioCalls {}

/** A screen's line to Studio, from `StudioScreen.connect()`: where it is open, the view it saved last time, Studio's
 *  API as typed calls (`getTickets({ status: 'todo' })`), the app's own backend (`server.get('hello')`), and the
 *  other calls Studio offers it. A call Studio does not offer here rejects with `StudioRefused`; one Studio's API
 *  answers with a failure throws `StudioError`. */
export class StudioScreen<State = unknown> {
  private current: HostContext
  private constructor(
    private readonly channel: RpcChannel,
    started: HostInitialized,
    private readonly overlays: OverlayWatch | null,
  ) {
    this.current = started.hostContext
    this.capabilities = started.hostCapabilities
    this.savedState = started.studio.state as State | null
    channel.on(BridgeMethod.ContextChanged, (context) => (this.current = context as HostContext))
    const send = bridgeTransport(channel)
    Object.assign(this, ApiCalls.of(send))
    this.server = new ServerCalls(send)
  }

  /** The app's own backend, through Studio. */
  readonly server: ServerCalls

  readonly capabilities: HostCapabilities
  /** The view this screen saved in this chat last time, or null. */
  readonly savedState: State | null

  /** Starts the bridge with Studio's page. */
  static async connect<State = unknown>(windows: BridgeWindows = { self: window, parent: window.parent }) {
    const channel = new RpcChannel(windows)
    const started = await channel.request<HostInitialized>(BridgeMethod.Initialize, {
      protocolVersion: BRIDGE_PROTOCOL,
      appCapabilities: {},
    })
    channel.notify(BridgeMethod.Initialized)
    loadPickScript(globalThis.document, started.hostCapabilities.studio.pick)
    const overlays = OverlayWatch.forScreen(globalThis.document, channel, started.hostCapabilities.studio.overlay)
    return new StudioScreen<State>(channel, started, overlays)
  }

  get context(): HostContext {
    return this.current
  }

  /** Calls `listener` whenever where the screen is open changes, as when the page turns dark. */
  onContextChange(listener: (context: HostContext) => void) {
    return this.channel.on(BridgeMethod.ContextChanged, (context) => listener(context as HostContext))
  }

  /** Calls one of the app's own tools that screens may call. */
  callTool(name: string, args: Record<string, unknown> = {}) {
    return this.channel.request<ToolResult>(BridgeMethod.CallTool, { name, arguments: args } satisfies ToolCall)
  }

  /** Writes a message into the chat's box, for the person to read and send. */
  writeMessage(text: string) {
    return this.channel.request<object>(BridgeMethod.Message, { role: 'user', content: [{ type: 'text', text }] })
  }

  /** Keeps the screen's view, as JSON, to be given back as `savedState` when it starts again in this chat. */
  saveState(state: State) {
    return this.channel.request<object>(BridgeMethod.SaveState, { state })
  }

  /** Tells Studio the route the screen is on, so its tab opens there again; nothing where Studio keeps none. */
  saveRoute(route: string) {
    if (!this.capabilities.studio.route) return Promise.resolve({})
    return this.channel.request<object>(BridgeMethod.SaveRoute, { route })
  }

  /** Tells Studio of an error the screen's boundary caught and shows a page for, so its developer can ask for a fix. */
  reportError(error: unknown) {
    this.channel.notify(BridgeMethod.Error, screenErrorOf(error, true))
  }

  /** In a card's picker: hands back what was picked, a title for its chip and the text the agent reads. */
  pickCard(title: string, text: string) {
    return this.channel.request<object>(BridgeMethod.PickCard, { title, text })
  }

  close() {
    this.overlays?.stop()
    this.channel.close()
  }
}
