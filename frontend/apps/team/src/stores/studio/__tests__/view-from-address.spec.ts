import { describe, expect, it } from 'vitest'
import { viewFromAddress } from '../view-from-address'

describe('viewFromAddress', () => {
  it('should read the tab from the path and the rest from the query', () => {
    const params = new URLSearchParams('tabs=changes,code&file=api/views.py&line=12&side=details&reviews=design')

    expect(viewFromAddress('code', params)).toEqual({
      page: 'code',
      tabs: ['changes', 'code'],
      file: 'api/views.py',
      line: 12,
      side: 'details',
      reviews: 'design',
    })
  })

  it('should tell the code search\'s "match case" from an open test case, both once named `case`', () => {
    expect(viewFromAddress(undefined, new URLSearchParams('q=limit&case=1&re=1&results=hidden'))).toEqual({
      query: 'limit',
      matchCase: true,
      regex: true,
      resultsHidden: true,
    })
    expect(viewFromAddress(undefined, new URLSearchParams('case=tc-4'))).toEqual({ testCase: 'tc-4' })
  })

  it('should say nothing for an address that says nothing of the view', () => {
    expect(viewFromAddress(undefined, new URLSearchParams('start=t-1'))).toBeNull()
  })
})
