import { describe, expect, it, vi } from 'vitest'
import type { DragEvent } from 'react'
import { mergedDrops } from '../utils/merged-drops'

const handlers = () => ({ onDragOver: vi.fn(), onDragLeave: vi.fn(), onDrop: vi.fn() })

describe('mergedDrops', () => {
  it('should be held over while any drop is, and hand each drag to every drop that takes one', () => {
    const tickets = { isOver: false, handlers: handlers() }
    const threats = { isOver: true, handlers: handlers() }
    const merged = mergedDrops([tickets, threats, { isOver: false }])
    const event = {} as DragEvent

    merged.handlers?.onDrop(event)

    expect(merged.isOver).toBe(true)
    expect(tickets.handlers.onDrop).toHaveBeenCalledWith(event)
    expect(threats.handlers.onDrop).toHaveBeenCalledWith(event)
  })

  it('should take nothing where no drop does', () => {
    expect(mergedDrops([{ isOver: false }]).handlers).toBeUndefined()
  })
})
