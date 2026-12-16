import { createElement, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ProjectDocument } from '@blacksmith/api'
import { artifactFileTextKey } from '@blacksmith/common/queries/project-docs'
import { PAGE_DRAFT } from '../../utils/page-draft'
import { useArtifactsStore } from '@/stores/artifacts/artifacts-store'
import { useArtifactDraft } from '../use-artifact-draft'
import { useArtifactSave } from '../use-artifact-save'

const update = { mutate: vi.fn(), isPending: false, error: null }
const putFile = vi.fn()

vi.mock('@blacksmith/common/queries/project-docs', async (actual) => ({
  ...(await actual<object>()),
  useUpdateProjectDoc: () => update,
}))

let queryClient: QueryClient
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children)
vi.mock('@blacksmith/common/queries/uploads', () => ({ useGrantedUpload: () => putFile }))

/** A page's draft and its saving, as an editor and the autosave beside it use them. */
const useEditing = (fileText?: string) => ({
  ...useArtifactDraft(page, PAGE_DRAFT, fileText),
  save: useArtifactSave(page, PAGE_DRAFT, fileText),
})

const page = {
  id: 'p-1',
  project: 'proj-1',
  title: 'Rota',
  summary: '',
  file_url: 'https://bucket/page.html',
} as ProjectDocument

describe('useArtifactDraft and useArtifactSave, for a page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryClient = new QueryClient()
    useArtifactsStore.setState({ entries: {} })
  })

  it('should put changed HTML in storage straight from the app, then save its upload', () => {
    putFile.mockImplementation((_file: File, _owner: string, callbacks: { onSuccess: (id: string) => void }) =>
      callbacks.onSuccess('upload-1'),
    )
    const { result } = renderHook(() => useEditing('<h1>Rota</h1>'), { wrapper })

    act(() => result.current.change({ html: '<p>Tue: Lin</p>' }))
    act(() => result.current.save())

    const file = putFile.mock.calls[0]?.[0] as File
    expect([file.name, file.type]).toEqual(['page.html', 'text/plain'])
    expect(putFile).toHaveBeenCalledWith(file, 'proj-1', expect.anything())
    expect(update.mutate).toHaveBeenCalledWith(
      { docId: 'p-1', title: 'Rota', summary: '', content: { upload_id: 'upload-1' } },
      expect.anything(),
    )
  })

  it('should save a new title without putting the unchanged HTML in storage again', () => {
    const { result } = renderHook(() => useEditing('<h1>Rota</h1>'), { wrapper })

    act(() => result.current.change({ title: 'Rota for May' }))
    act(() => result.current.save())

    expect(putFile).not.toHaveBeenCalled()
    expect(update.mutate).toHaveBeenCalledWith(
      { docId: 'p-1', title: 'Rota for May', summary: '', content: undefined },
      expect.anything(),
    )
  })

  it('should keep the HTML it saved under the saved version, so it is not read back', () => {
    putFile.mockImplementation((_file: File, _owner: string, callbacks: { onSuccess: (id: string) => void }) =>
      callbacks.onSuccess('upload-1'),
    )
    update.mutate.mockImplementation((_input: unknown, callbacks: { onSuccess: (saved: ProjectDocument) => void }) =>
      callbacks.onSuccess({ ...page, updated_at: '2026-12-12T15:00:00Z' }),
    )
    const { result } = renderHook(() => useEditing('<h1>Rota</h1>'), { wrapper })

    act(() => result.current.change({ html: '<p>Tue: Lin</p>' }))
    act(() => result.current.save())

    expect(queryClient.getQueryData(artifactFileTextKey({ id: 'p-1', updated_at: '2026-12-12T15:00:00Z' }))).toBe(
      '<p>Tue: Lin</p>',
    )
  })

  it("should wait for the page's file before taking it as the draft", () => {
    const { result } = renderHook(() => useEditing(), { wrapper })

    expect(result.current.draft).toEqual(PAGE_DRAFT.empty)
  })

  it('should keep one draft for the artifact however many editors show it, saving it once', () => {
    const first = renderHook(() => useEditing('<h1>Rota</h1>'), { wrapper })
    const second = renderHook(() => useEditing('<h1>Rota</h1>'), { wrapper })

    act(() => first.result.current.change({ title: 'Rota for May' }))
    act(() => second.result.current.save())
    act(() => first.result.current.save())

    expect(second.result.current.draft.title).toBe('Rota for May')
    expect(update.mutate).toHaveBeenCalledTimes(1)
  })

  it('should keep a change not yet saved once its editor closes, for the next one to open', () => {
    const editor = renderHook(() => useEditing('<h1>Rota</h1>'), { wrapper })
    act(() => editor.result.current.change({ html: '<p>Wed: Sam</p>' }))
    editor.unmount()

    const next = renderHook(() => useEditing('<h1>Rota</h1>'), { wrapper })

    expect(next.result.current.draft.html).toBe('<p>Wed: Sam</p>')
  })
})
