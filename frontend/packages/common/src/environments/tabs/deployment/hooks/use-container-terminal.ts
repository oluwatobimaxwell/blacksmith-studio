import { useEffect, useRef, useState } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { buildWsUrl, getTokenProvider } from '@blacksmith/api'
import { decodeTerminalOutput, encodeTerminalInput } from '../utils/terminal-bytes'
import { terminalPath } from '../utils/terminal-path'
import { terminalTheme } from '../utils/terminal-theme'

export type TerminalState = 'connecting' | 'ready' | 'ended' | 'refused'

interface Message {
  type: 'ready' | 'output' | 'exit' | 'error'
  data?: string
  code?: number | null
  error?: string
  message?: string
}

/**
 * A shell in one of the served deploy's containers, drawn by xterm in the element `ref` is given: what is typed goes
 * to the server as it is typed, what the shell prints comes back the same way, and the terminal follows its element's
 * size. Opening again, after the shell ends, starts a fresh one.
 */
export function useContainerTerminal(projectId: string, deploymentId: string, container: string) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [state, setState] = useState<TerminalState>('connecting')
  const [note, setNote] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element || !projectId || !deploymentId || !container) return undefined
    setState('connecting')
    setNote('')
    const terminal = new Terminal({
      cursorBlink: true,
      fontSize: 12.5,
      fontFamily: 'JetBrains Mono, monospace',
      theme: terminalTheme(),
      scrollback: 5000,
    })
    const fit = new FitAddon()
    terminal.loadAddon(fit)
    terminal.open(element)
    fit.fit()
    let socket: WebSocket | null = null
    let isClosed = false

    const send = (payload: object) => {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload))
    }
    void (async () => {
      const token = (await getTokenProvider()()) ?? undefined
      if (isClosed) return
      socket = new WebSocket(
        buildWsUrl(terminalPath(projectId, deploymentId, container, terminal.cols, terminal.rows), token),
      )
      socket.onmessage = (event) => {
        const message = JSON.parse(String(event.data)) as Message
        if (message.type === 'ready') {
          setState('ready')
          terminal.focus()
        } else if (message.type === 'output' && message.data) {
          terminal.write(decodeTerminalOutput(message.data))
        } else if (message.type === 'exit') {
          setState(message.error ? 'refused' : 'ended')
          setNote(
            message.error || (message.code != null ? `The shell ended with code ${message.code}.` : 'The shell ended.'),
          )
        } else if (message.type === 'error') {
          setState('refused')
          setNote(message.message || 'The terminal could not open.')
        }
      }
      socket.onclose = () => setState((now) => (now === 'connecting' || now === 'ready' ? 'ended' : now))
    })()

    const typing = terminal.onData((text) => send({ type: 'input', data: encodeTerminalInput(text) }))
    const sizing = terminal.onResize(({ cols, rows }) => send({ type: 'resize', cols, rows }))
    const observer = new ResizeObserver(() => fit.fit())
    observer.observe(element)

    return () => {
      isClosed = true
      observer.disconnect()
      typing.dispose()
      sizing.dispose()
      socket?.close()
      terminal.dispose()
    }
  }, [projectId, deploymentId, container, attempt])

  return { ref, state, note, reopen: () => setAttempt((count) => count + 1) }
}
