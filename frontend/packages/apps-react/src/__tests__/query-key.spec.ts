import { QueryKey } from '../query/query-key'

describe('QueryKey', () => {
  it('should key an answer by its resource, its call and its arguments', () => {
    expect(QueryKey.of('getTicket', { id: 't1' })).toEqual(['tickets', 'getTicket', { id: 't1' }])
    expect(QueryKey.of('getSprints', undefined)).toEqual(['sprints', 'getSprints', {}])
  })
})
