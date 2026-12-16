import { fromTextField } from '../editing/from-text-field'
import type { KeyboardEvent } from 'react'
import { centreBoard } from '../canvas/centre-board'
import { fullSize, zoomedAbout } from '../canvas/view-moves'
import { useBoardApi } from '../store/board-store-context'
import type { ToolName } from '../store/board-state'
import { useElementActions } from './use-element-actions'

/** Tools picked by a key, as on other boards. */
const TOOL_KEYS: Record<string, ToolName> = {
  v: 'select',
  h: 'hand',
  t: 'make:text',
  n: 'make:note',
  g: 'make:container',
  r: 'make:shape',
  a: 'make:arrow',
  p: 'make:stroke',
  b: 'make:table',
}

/** How far the arrow keys move what is selected, in board units: a little, or more with Shift. */
const NUDGE = 1
const SHOVE = 10
/** How much one press of zoom in or out zooms. */
const ZOOM_STEP = 1.2
const ARROWS: Record<string, [number, number]> = {
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
}

/** The board's keys, while it has focus and no words are being typed: undo and redo, select all, delete, duplicate,
 *  nudging with the arrows, zooming, front and back, escape and the tools. Copying and pasting come as the page's
 *  own clipboard events. */
export function useBoardKeys() {
  const store = useBoardApi()
  const actions = useElementActions()
  return (event: KeyboardEvent) => {
    if (fromTextField(event.target)) return
    const state = store.getState()
    const command = event.metaKey || event.ctrlKey
    const key = event.key.toLowerCase()
    const act = (run: () => void) => {
      event.preventDefault()
      run()
    }
    if (command && key === 'z') return act(event.shiftKey ? state.redo : state.undo)
    if (command && key === 'd') return act(actions.duplicate)
    if (command && key === 'a') return act(actions.selectAll)
    if (command && key === ']') return act(actions.bringToFront)
    if (command && key === '[') return act(actions.sendToBack)
    if (command && (key === '=' || key === '+'))
      return act(() => state.setView(zoomedAbout(state.view, state.screen, ZOOM_STEP)))
    if (command && key === '-') return act(() => state.setView(zoomedAbout(state.view, state.screen, 1 / ZOOM_STEP)))
    if (event.shiftKey && event.code === 'Digit1') return act(() => centreBoard(store))
    if (event.shiftKey && event.code === 'Digit0') return act(() => state.setView(fullSize(state.view, state.screen)))
    const arrow = ARROWS[key]
    if (arrow && state.selection.length) {
      const step = event.shiftKey ? SHOVE : NUDGE
      return act(() => actions.nudge(arrow[0] * step, arrow[1] * step))
    }
    if (key === 'delete' || key === 'backspace') return act(actions.remove)
    if (key === 'escape') return act(() => state.select([]))
    if (!command && TOOL_KEYS[key]) return act(() => state.setTool(TOOL_KEYS[key]!))
  }
}
