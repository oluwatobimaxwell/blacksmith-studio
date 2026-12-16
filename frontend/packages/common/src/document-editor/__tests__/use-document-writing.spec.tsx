import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { useDocumentWriting } from '../hooks/use-document-writing'
import type { DocumentSections } from '../hooks/use-document-sections'
import { formValues } from '../utils/form-values'
import { isNewerThanSave } from '../utils/is-newer-than-save'
import type { ChatView } from '../../chat-view'

interface Values {
  goal: string
  brief: string
}

type Write = {
  tool: 'write_goal' | 'write_brief'
  section: 'goal' | 'brief'
  view: ChatView | null
  written_at: string
  text: string
}

const VIEW: ChatView = { kind: 'sprint_writing', sprint: 's1' }

const SAVED_AT = '2026-11-13T10:00:00Z'
const LATER = '2026-11-13T11:00:00Z'

function sections(): DocumentSections {
  return {
    scrollRef: { current: { scrollTo: vi.fn() } },
    activeId: null,
    register: vi.fn(),
    scrollTo: vi.fn(),
  } as unknown as DocumentSections
}

const apply = (values: Values, write: Write): Values => ({ ...values, [write.section]: write.text })

function setup() {
  const page = sections()
  const hook = renderHook(() => {
    const form = useForm<Values>({ defaultValues: { goal: '', brief: '' } })
    return {
      form,
      writing: useDocumentWriting<Values, Write>({
        values: formValues(form),
        sections: page,
        savedAt: SAVED_AT,
        apply,
        view: VIEW,
      }),
    }
  })
  return { page, hook }
}

describe('useDocumentWriting', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('should play writes that land together one at a time, following each down the page', () => {
    const { page, hook } = setup()
    const goal: Write = {
      tool: 'write_goal',
      section: 'goal',
      view: VIEW,
      text: 'Customers can pay',
      written_at: LATER,
    }
    const brief: Write = { tool: 'write_brief', section: 'brief', view: VIEW, text: 'Why', written_at: LATER }

    act(() => {
      hook.result.current.writing.target.apply('c1', goal)
      hook.result.current.writing.target.apply('c2', brief)
    })

    expect(hook.result.current.writing.section).toBe('goal')
    expect(page.scrollTo).toHaveBeenLastCalledWith('goal')
    act(() => vi.advanceTimersByTime(400))
    expect(hook.result.current.form.getValues('goal')).toBe('Customers can pay')
    expect(hook.result.current.form.getValues('brief')).toBe('')

    act(() => vi.advanceTimersByTime(800))
    expect(hook.result.current.writing.section).toBe('brief')
    act(() => vi.advanceTimersByTime(2000))
    expect(hook.result.current.form.getValues('brief')).toBe('Why')
    expect(hook.result.current.writing.section).toBeNull()
    expect(hook.result.current.writing.hasWritten).toBe(true)
  })

  it('should leave alone a write older than the last save, and one put in already', () => {
    const { hook } = setup()
    const target = hook.result.current.writing.target
    const old: Write = {
      tool: 'write_goal',
      section: 'goal',
      view: VIEW,
      text: 'Old',
      written_at: '2026-11-13T09:00:00Z',
    }
    const fresh: Write = { ...old, written_at: LATER }

    expect(target.shouldApply('c1', old)).toBe(false)
    act(() => target.apply('c2', fresh))
    expect(hook.result.current.writing.target.shouldApply('c2', fresh)).toBe(false)
  })

  it('should leave alone a write for another editor', () => {
    const { hook } = setup()
    const write: Write = { tool: 'write_goal', section: 'goal', view: VIEW, text: 'Pay', written_at: LATER }

    expect(hook.result.current.writing.target.shouldApply('c1', write)).toBe(true)
    expect(
      hook.result.current.writing.target.shouldApply('c1', {
        ...write,
        view: { kind: 'sprint_writing', sprint: 's2' },
      }),
    ).toBe(false)
    expect(hook.result.current.writing.target.shouldApply('c1', { ...write, view: null })).toBe(false)
  })

  it('should mark where a write under way is going until it comes back', () => {
    const { hook } = setup()

    act(() => hook.result.current.writing.target.startWriting('c1', 'brief'))
    expect(hook.result.current.writing.section).toBe('brief')
    act(() => hook.result.current.writing.target.stopWriting('c1'))
    expect(hook.result.current.writing.section).toBeNull()
  })
})

describe('isNewerThanSave', () => {
  it('should put in only what was written after the last save', () => {
    expect(isNewerThanSave(LATER, SAVED_AT)).toBe(true)
    expect(isNewerThanSave(LATER, '2026-11-13T12:00:00Z')).toBe(false)
  })
})
