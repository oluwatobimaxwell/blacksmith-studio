import { describe, expect, it } from 'vitest'
import { designAddress } from '../utils/design-address'

const BASE = 'https://staging.example.com/app'

describe('designAddress', () => {
  it('should take a path on the test environment', () => {
    expect(designAddress('/settings?tab=1', BASE)).toBe('https://staging.example.com/settings?tab=1')
  })

  it('should keep a full address as typed', () => {
    expect(designAddress('http://localhost:5173/x', BASE)).toBe('http://localhost:5173/x')
  })

  it('should give a bare host https', () => {
    expect(designAddress('example.org/page', BASE)).toBe('https://example.org/page')
  })

  it('should go back to the test environment when cleared', () => {
    expect(designAddress('  ', BASE)).toBe(BASE)
  })
})
