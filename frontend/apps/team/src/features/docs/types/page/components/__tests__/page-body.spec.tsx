import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { PageEditorState } from '../../hooks/use-page-editor'
import { PageBody } from '../page-body'

const page = (over: Partial<PageEditorState> = {}) =>
  ({
    tab: 'preview',
    isLoading: false,
    loadError: '',
    draft: { title: 'Rota', summary: '', html: '' },
    previewHtml: '',
    running: '',
    isEmpty: true,
    starters: { canAsk: true, asked: null, ask: vi.fn() },
    setTab: vi.fn(),
    frame: { ref: { current: null }, onLoad: vi.fn() },
    agent: { track: vi.fn(), boxes: {} },
    comments: {
      canPin: false,
      isPicking: false,
      placed: null,
      comments: { raw: [], views: [], activeId: null, select: vi.fn() },
    },
    change: vi.fn(),
    ...over,
  }) as unknown as PageEditorState

describe('PageBody', () => {
  it('should show the shape of a page while it first loads, in either view', () => {
    render(<PageBody page={page({ isLoading: true })} />)

    expect(screen.getAllByLabelText('Loading the page')).toHaveLength(2)
  })

  it('should offer ways to start a page with no HTML', () => {
    const state = page()
    render(<PageBody page={state} />)

    screen.getByRole('button', { name: 'A dashboard' }).click()
    screen.getByRole('button', { name: 'Write the HTML' }).click()

    expect(state.starters.ask).toHaveBeenCalledWith(expect.objectContaining({ label: 'A dashboard' }))
    expect(state.setTab).toHaveBeenCalledWith('code')
  })

  it('should keep the running page mounted under Code, as it was when last shown', () => {
    const html = '<h1>Rota</h1>'
    render(
      <PageBody
        page={page({
          tab: 'code',
          draft: { title: 'Rota', summary: '', html: `${html}<p>x</p>` },
          previewHtml: html,
          isEmpty: false,
          running: html,
        })}
      />,
    )

    expect(screen.getByTitle('Rota')).toHaveAttribute('srcdoc', html)
    expect(screen.getByTitle('Rota')).not.toBeVisible()
  })
})
