import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useBlockEditor, type BlockEditorContent } from './use-block-editor'

const fromMarkdown = (markdown: string): BlockEditorContent => ({ blocks: null, markdown })

describe('useBlockEditor', () => {
  it('should build blocks from markdown without counting it as a change', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useBlockEditor({ content: fromMarkdown('# Rota\n\nMon: Ada'), onChange }))

    expect(result.current.document.map((block) => block.type)).toEqual(['heading', 'paragraph'])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should hand on a change written in it, with its markdown', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useBlockEditor({ content: fromMarkdown('Mon: Ada'), onChange }))

    act(() => {
      const editor = result.current
      editor.insertBlocks([{ type: 'paragraph', content: 'Tue: Lin' }], editor.document[0]!, 'after')
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]![0].markdown).toContain('Tue: Lin')
    expect(onChange.mock.calls[0]![0].blocks).toHaveLength(2)
  })

  it('should leave content it already shows alone', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(({ content }) => useBlockEditor({ content, onChange }), {
      initialProps: { content: fromMarkdown('Mon: Ada') },
    })
    const shown = result.current.document

    rerender({ content: { blocks: structuredClone(shown), markdown: 'Mon: Ada' } })

    expect(result.current.document[0]!.id).toBe(shown[0]!.id)
    expect(onChange).not.toHaveBeenCalled()
  })
})
