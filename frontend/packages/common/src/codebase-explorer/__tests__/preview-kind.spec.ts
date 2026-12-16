/**
 * Which files have a second form, and which open on it.
 *
 * The list is closed rather than open-ended because most of a
 * codebase has no second form: the source of a `.py` is the `.py`.
 * Offering a Preview tab there would show the same thing twice or
 * nothing at all.
 */
import { describe, expect, it } from 'vitest'
import { opensRenderedFor, previewKindOf } from '../utils/preview-kind'

describe('previewKindOf', () => {
  it('should know the four kinds that read differently from how they are written', () => {
    expect(previewKindOf('README.md')).toBe('markdown')
    expect(previewKindOf('public/logo.svg')).toBe('svg')
    expect(previewKindOf('data/patients.csv')).toBe('table')
    expect(previewKindOf('frontend/index.html')).toBe('html')
  })

  it('should answer with nothing where the source is the artifact', () => {
    // Not an oversight: there is no second rendering of a Python
    // module, and a Preview tab showing the same thing would be worse
    // than no tab.
    expect(previewKindOf('backend/apps/bookings/models.py')).toBeNull()
    expect(previewKindOf('docker-compose.yml')).toBeNull()
    expect(previewKindOf('Dockerfile')).toBeNull()
    expect(previewKindOf('bin/entrypoint.sh')).toBeNull()
    expect(previewKindOf('db/schema.sql')).toBeNull()
  })

  it('should not care about case or the path around the file', () => {
    expect(previewKindOf('docs/blueprints/AUTHORING.MD')).toBe('markdown')
  })
})

describe('opensRenderedFor', () => {
  it('should open a file on the form it exists for', () => {
    expect(opensRenderedFor('markdown')).toBe(true)
    expect(opensRenderedFor('svg')).toBe(true)
    expect(opensRenderedFor('table')).toBe(true)
  })

  it('should open HTML as source', () => {
    // In these repositories an `.html` file is a Django template full
    // of `{% %}` or the shell a bundler injects into, so its rendered
    // form is broken or blank. Leading with that reads as the preview
    // being broken rather than the file being a fragment.
    expect(opensRenderedFor('html')).toBe(false)
  })
})
