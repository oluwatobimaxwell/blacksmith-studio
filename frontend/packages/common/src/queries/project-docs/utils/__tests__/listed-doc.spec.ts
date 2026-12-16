import { describe, expect, it } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import type { ProjectDocument } from '@blacksmith/api'
import { listedDoc } from '../listed-doc'

const doc = (id: string) => ({ id, title: id }) as ProjectDocument

describe('listedDoc', () => {
  it('should find a doc in a list or the library already read', () => {
    const client = new QueryClient()
    client.setQueryData([{ _id: 'projectsDocumentsList', query: { project_id: 'p' } }], { results: [doc('a')] })
    client.setQueryData([{ _id: 'projectsDocumentsLibraryRetrieve' }], { documents: [doc('b')] })

    expect(listedDoc(client, 'a')?.title).toBe('a')
    expect(listedDoc(client, 'b')?.title).toBe('b')
    expect(listedDoc(client, 'c')).toBeUndefined()
  })
})
