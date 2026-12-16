import { describe, expect, it } from 'vitest'
import type { DisciplineSettings } from '@blacksmith/api'
import { disciplineSummary } from '../discipline-summary'

const discipline = (overrides: Partial<DisciplineSettings>): DisciplineSettings => ({
  key: 'r',
  label: 'Discipline',
  description: '',
  focus: '',
  writes_code: false,
  is_custom: true,
  is_hidden: false,
  is_fallback: false,
  holders: 0,
  ...overrides,
})

describe('disciplineSummary', () => {
  it("should use the discipline's own description first", () => {
    expect(disciplineSummary(discipline({ description: 'Contracts.', focus: 'backend' }))).toBe('Contracts.')
  })

  it('should name the focus of an engineering discipline called something else', () => {
    expect(disciplineSummary(discipline({ label: 'Platform', focus: 'infrastructure' }))).toBe(
      'Works on the code as Infrastructure',
    )
  })

  it('should not repeat a focus the name already says', () => {
    expect(disciplineSummary(discipline({ label: 'Backend', focus: 'backend' }))).toBe('Works on the code')
  })

  it('should say when a discipline is not on the code', () => {
    expect(disciplineSummary(discipline({}))).toBe('Not on the code')
  })
})
