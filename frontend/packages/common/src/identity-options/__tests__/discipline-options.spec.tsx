import { describe, expect, it } from 'vitest'
import { disciplineOptions } from '../identity-options'

describe('disciplineOptions', () => {
  it('should keep the server order and give an engineering discipline its focus blurb', () => {
    const options = disciplineOptions([
      { key: 'backend', label: 'Backend', focus: 'backend', description: '', writes_code: true },
      { key: 'sales', label: 'Sales', focus: '', description: '', writes_code: false },
    ])

    expect(options.map((option) => option.id)).toEqual(['backend', 'sales'])
    expect(options[0]?.description).toBeTruthy()
    expect(options[1]?.description).toBeUndefined()
  })

  it('should offer a discipline the app has never heard of, by the focus it names', () => {
    const [sre] = disciplineOptions([
      { key: 'sre', label: 'Site Reliability', focus: 'infrastructure', description: '', writes_code: true },
    ])

    expect(sre).toMatchObject({ id: 'sre', label: 'Site Reliability' })
    expect(sre?.description).toBeTruthy()
  })

  it("should describe a workspace's own discipline in its own words", () => {
    const [legal] = disciplineOptions([
      { key: 'c-1', label: 'Legal', focus: '', description: 'Contracts and compliance.', writes_code: false },
    ])

    expect(legal?.description).toBe('Contracts and compliance.')
  })
})
