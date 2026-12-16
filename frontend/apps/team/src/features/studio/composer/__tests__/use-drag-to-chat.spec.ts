import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DragEvent } from 'react'
import { useDragToChat } from '../hooks/use-drag-to-chat'
import type { SidePanel } from '../../side-panel/hooks/use-side-panel'

const drag = (...types: string[]) => ({ dataTransfer: { types } }) as unknown as DragEvent

function bringOut(takesCode = true, takesNotes = true) {
  const panel = { showChat: vi.fn() } as unknown as SidePanel
  return { panel, start: useDragToChat(panel, takesCode, takesNotes) }
}

describe('useDragToChat', () => {
  afterEach(() => vi.useRealTimers())

  it('should bring the chat out as soon as a file is dragged from the code', () => {
    const { panel, start } = bringOut()

    start(drag('application/x-blacksmith-code-path'))

    expect(panel.showChat).toHaveBeenCalled()
  })

  it("should bring the chat out once a design note's drag is under way, not as it starts", () => {
    vi.useFakeTimers()
    const { panel, start } = bringOut()

    start(drag('application/x-blacksmith-design-note'))
    expect(panel.showChat).not.toHaveBeenCalled()

    vi.runAllTimers()
    expect(panel.showChat).toHaveBeenCalled()
  })

  it('should leave the panel alone for other drags, and for whoever cannot chat', () => {
    vi.useFakeTimers()
    const { panel, start } = bringOut(false, false)

    start(drag('application/x-blacksmith-design-note'))
    start(drag('application/x-blacksmith-code-path'))
    start(drag('Files'))
    vi.runAllTimers()

    expect(panel.showChat).not.toHaveBeenCalled()
  })
})
