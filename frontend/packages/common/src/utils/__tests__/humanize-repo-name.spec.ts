import { describe, expect, it } from 'vitest'
import { humanizeRepoName } from '../humanize-repo-name'

describe('humanizeRepoName', () => {
  it('should turn a slug into a sentence-case name', () => {
    expect(humanizeRepoName('hospital-management-system')).toBe('Hospital management system')
  })

  it('should treat dots and underscores as spaces too', () => {
    expect(humanizeRepoName('my_app.web')).toBe('My app web')
  })

  it('should leave nothing as nothing', () => {
    expect(humanizeRepoName('--')).toBe('')
  })
})
