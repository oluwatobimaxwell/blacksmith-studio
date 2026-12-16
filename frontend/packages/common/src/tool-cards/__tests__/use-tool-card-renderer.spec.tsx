import { describe, expect, it, vi } from 'vitest'
import { render, renderHook, screen } from '@blacksmith/test-utils'
import type { ContentBlock, ConversationMessage } from '@blacksmith/ui-kit'
import { useToolCardRenderer } from '../hooks/use-tool-card-renderer'

type ToolUseBlock = Extract<ContentBlock, { type: 'tool_use' }>

function block(name: string): ToolUseBlock {
  return { type: 'tool_use', id: 'tu-1', name, input: {} }
}

function renderer(onOpenCall = vi.fn()) {
  return renderHook(() => useToolCardRenderer({ onOpenCall })).result.current
}

describe('useToolCardRenderer', () => {
  it('should show a call as working until its result lands', () => {
    render(<>{renderer()(block('draft_sprint_tasks'), {} as ConversationMessage)}</>)

    expect(screen.getByText('Drafting tasks')).toBeInTheDocument()
    expect(screen.getByText('Working')).toBeInTheDocument()
  })

  it('should show what the call made once it has', () => {
    const message = {
      toolCards: {
        'tu-1': {
          tool: 'add_task',
          ok: true,
          tasks: [{ id: 't', sprintId: 's', code: 'LND-1', title: 'Sign in' }],
          data: {},
        },
      },
    } as unknown as ConversationMessage
    render(<>{renderer()(block('add_task'), message)}</>)

    expect(screen.getByText('Added LND-1')).toBeInTheDocument()
  })

  it("should open the call's details", async () => {
    const onOpenCall = vi.fn()
    const { user } = render(<>{renderer(onOpenCall)(block('add_task'), {} as ConversationMessage)}</>)

    await user.click(screen.getByRole('button', { name: 'Details' }))

    expect(onOpenCall).toHaveBeenCalledWith('tu-1')
  })

  it('should hide a call with no card', () => {
    expect(renderer()(block('read_tasks'), {} as ConversationMessage)).toBeNull()
  })

  it("should draw a surface's own card for a tool it knows, and share the running and refused states", () => {
    const views = { propose_tasks: { working: 'Suggesting tasks', render: () => <p>Two tasks up</p> } }
    const draw = renderHook(() => useToolCardRenderer({ views })).result.current
    const done = {
      toolCards: { 'tu-1': { tool: 'propose_tasks', ok: true, data: {} } },
    } as unknown as ConversationMessage
    const refused = {
      toolCards: { 'tu-1': { tool: 'propose_tasks', ok: false, message: 'That sprint is closed.', data: {} } },
    } as unknown as ConversationMessage

    const { unmount } = render(<>{draw(block('propose_tasks'), {} as ConversationMessage)}</>)
    expect(screen.getByText('Suggesting tasks')).toBeInTheDocument()
    unmount()
    const second = render(<>{draw(block('propose_tasks'), done)}</>)
    expect(screen.getByText('Two tasks up')).toBeInTheDocument()
    second.unmount()
    render(<>{draw(block('propose_tasks'), refused)}</>)
    expect(screen.getByText('That sprint is closed.')).toBeInTheDocument()
  })

  it("should hide the planner's calls and proposals", () => {
    expect(renderer()(block('finalize_sprint_brief'), {} as ConversationMessage)).toBeNull()
    expect(renderer()(block('review_sprint'), {} as ConversationMessage)).toBeNull()
  })
})
