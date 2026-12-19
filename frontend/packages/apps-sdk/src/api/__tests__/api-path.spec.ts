import { ApiPath } from '../api-path'
import type { OperationSpec } from '../operation-spec'

const UPDATE: OperationSpec = { method: 'PATCH', path: 'tickets/{id}/', pathParams: ['id'], query: [], body: true }
const LIST: OperationSpec = { method: 'GET', path: 'tickets/', pathParams: [], query: ['status', 'code'], body: false }

describe('ApiPath', () => {
  it('should fill in the path and leave the rest as the body', () => {
    const args = { id: 'a b', title: 'New', priority: 'high' }

    expect(ApiPath.of(UPDATE, args)).toBe('tickets/a%20b/')
    expect(ApiPath.bodyOf(UPDATE, args)).toEqual({ title: 'New', priority: 'high' })
  })

  it('should give the query it takes, repeating a list and leaving out what is not set', () => {
    expect(ApiPath.of(LIST, { status: ['todo', 'doing'], code: undefined })).toBe('tickets/?status=todo&status=doing')
    expect(ApiPath.of(LIST, {})).toBe('tickets/')
    expect(ApiPath.bodyOf(LIST, { status: 'todo' })).toBeUndefined()
  })
})
