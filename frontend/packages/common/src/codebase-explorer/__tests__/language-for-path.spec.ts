/**
 * Which highlighter a file gets.
 *
 * The kit's `toCodeViewerLanguage` maps markdown fence names — the
 * word after three backticks — which is a different question from
 * what a file on disk is. Enough of them coincide to look like it
 * would work; `.tsx`, `.py` and `.yml` are the ones that prove it
 * does not.
 */
import { describe, expect, it } from 'vitest'
import { languageForPath } from '../utils/language-for-path'

describe('languageForPath', () => {
  it('should read the extension, not the path around it', () => {
    expect(languageForPath('backend/apps/bookings/models.py')).toBe('python')
    expect(languageForPath('src/pages/home.tsx')).toBe('tsx')
    expect(languageForPath('config/settings.yml')).toBe('yaml')
  })

  it('should know the files that have no extension', () => {
    expect(languageForPath('Dockerfile')).toBe('docker')
    expect(languageForPath('deploy/Makefile')).toBe('makefile')
    expect(languageForPath('Gemfile')).toBe('ruby')
  })

  it('should treat a suffixed name as the thing it is named after', () => {
    expect(languageForPath('Dockerfile.dev')).toBe('docker')
    // The leading dot belongs to the name: `.env.local` is an env
    // file, not a `local` one.
    expect(languageForPath('.env.local')).toBe('bash')
  })

  it('should reach the languages the viewer had to register itself', () => {
    // `prism-react-renderer` bundles about thirty grammars and none of
    // these is among them, so before the viewer registered them these
    // files opened as grey text next to fully coloured ones.
    expect(languageForPath('pyproject.toml')).toBe('toml')
    expect(languageForPath('bin/entrypoint.sh')).toBe('bash')
    expect(languageForPath('app/models/user.rb')).toBe('ruby')
    expect(languageForPath('src/main.php')).toBe('php')
    expect(languageForPath('styles/theme.scss')).toBe('scss')
  })

  it('should fall back to plain rather than guess', () => {
    // Legible and never wrong, which is the right trade for a file
    // nobody mapped.
    expect(languageForPath('data/export.parquet')).toBe('plain')
    expect(languageForPath('LICENSE')).toBe('plain')
  })

  it('should not care about case', () => {
    expect(languageForPath('SCRIPT.SH')).toBe('bash')
  })
})
