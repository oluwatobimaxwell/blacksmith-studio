import { describe, expect, it } from 'vitest'
import { suggestBranchName } from '../suggest-branch-name'

describe('suggestBranchName', () => {
  it('combines uppercase code + slugified title + default feat/ prefix', () => {
    expect(
      suggestBranchName({
        code: 'HSEC-004',
        title: 'Student sign-up endpoint',
      }),
    ).toBe('feat/HSEC-004-student-sign-up-endpoint')
  })

  it('uppercases lowercase codes', () => {
    expect(suggestBranchName({ code: 'hsec-004', title: 'X' })).toBe('feat/HSEC-004-x')
  })

  it('honors a chosen prefix', () => {
    expect(
      suggestBranchName({
        code: 'ABC-1',
        title: 'Fix the cart',
        prefix: 'fix',
      }),
    ).toBe('fix/ABC-1-fix-the-cart')
  })

  it('omits the prefix when prefix is none', () => {
    expect(
      suggestBranchName({
        code: 'ABC-1',
        title: 'Reword',
        prefix: 'none',
      }),
    ).toBe('ABC-1-reword')
  })

  it('strips diacritics', () => {
    expect(suggestBranchName({ code: 'X-1', title: 'Crème brûlée' })).toBe('feat/X-1-creme-brulee')
  })

  it('collapses runs of non-alphanumerics into one dash', () => {
    expect(suggestBranchName({ code: 'X-1', title: '  hello —— world!!' })).toBe('feat/X-1-hello-world')
  })

  it('caps the title slug at 50 chars and trims trailing dashes', () => {
    const longTitle = 'a'.repeat(80)
    const result = suggestBranchName({ code: 'X-1', title: longTitle })
    expect(result).toBe(`feat/X-1-${'a'.repeat(50)}`)
  })

  it('returns just the code when the title slug is empty', () => {
    expect(suggestBranchName({ code: 'X-1', title: '!!!' })).toBe('feat/X-1')
  })

  it('returns just the code without prefix when title empty + none', () => {
    expect(suggestBranchName({ code: 'X-1', title: '', prefix: 'none' })).toBe('X-1')
  })
})
