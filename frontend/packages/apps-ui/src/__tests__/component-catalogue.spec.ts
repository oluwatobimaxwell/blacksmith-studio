import { readFileSync } from 'node:fs'
import { CATALOGUE, catalogue } from '../../scripts/component-catalogue.mjs'

describe('the component catalogue', () => {
  it('should list what the kit gives apps now: run `yarn catalogue` after the kit changes', () => {
    expect(readFileSync(CATALOGUE, 'utf8')).toBe(catalogue())
  })
})
