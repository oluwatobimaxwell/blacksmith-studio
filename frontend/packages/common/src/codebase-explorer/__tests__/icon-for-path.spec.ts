/**
 * Which icon a file gets.
 *
 * The point of the map is recognition before reading: a `.tsx` is the
 * React atom and a `.py` is the Python coils, so a folder of twelve
 * files sorts itself by eye. What these hold is that, plus the two
 * places the name has to beat the extension — `package.json` is
 * npm's file, and a lock file is nobody's.
 */
import { describe, expect, it } from 'vitest'
import { Database, File, FileCog, FileImage, FileSpreadsheet, FileTerminal, FileText, Lock, Type } from 'lucide-react'
import SiDjango from '@icons-pack/react-simple-icons/icons/SiDjango'
import SiDocker from '@icons-pack/react-simple-icons/icons/SiDocker'
import SiGit from '@icons-pack/react-simple-icons/icons/SiGit'
import SiJson from '@icons-pack/react-simple-icons/icons/SiJson'
import SiMarkdown from '@icons-pack/react-simple-icons/icons/SiMarkdown'
import SiNpm from '@icons-pack/react-simple-icons/icons/SiNpm'
import SiPython from '@icons-pack/react-simple-icons/icons/SiPython'
import SiReact from '@icons-pack/react-simple-icons/icons/SiReact'
import SiTypescript from '@icons-pack/react-simple-icons/icons/SiTypescript'
import { iconForPath } from '../utils/icon-for-path'

describe('iconForPath', () => {
  it('should give a file the mark of whatever owns it', () => {
    expect(iconForPath('backend/apps/bookings/models.py').Icon).toBe(SiPython)
    expect(iconForPath('src/pages/home.tsx').Icon).toBe(SiReact)
    expect(iconForPath('src/api/client.ts').Icon).toBe(SiTypescript)
    expect(iconForPath('README.md').Icon).toBe(SiMarkdown)
  })

  it('should fall back to a shape where no technology owns the file', () => {
    expect(iconForPath('notes.txt')).toEqual({ kind: 'shape', Icon: FileText })
    expect(iconForPath('public/logo.png').Icon).toBe(FileImage)
    expect(iconForPath('data/seed.csv').Icon).toBe(FileSpreadsheet)
    expect(iconForPath('db/schema.sql').Icon).toBe(Database)
    expect(iconForPath('fonts/Inter.woff2').Icon).toBe(Type)
  })

  it('should let the name beat the extension where the name is the point', () => {
    // `package.json` is npm's file, not JSON's — it is the one in the
    // folder anybody opens on purpose.
    expect(iconForPath('frontend/package.json').Icon).toBe(SiNpm)
    expect(iconForPath('backend/manage.py').Icon).toBe(SiDjango)
    expect(iconForPath('.gitignore').Icon).toBe(SiGit)
  })

  it('should know the dotfiles the tree can now reach', () => {
    // These were unreachable while the server filtered every dotfile
    // out of the listing.
    expect(iconForPath('.npmrc').Icon).toBe(SiNpm)
    expect(iconForPath('.editorconfig').Icon).toBe(FileCog)
    expect(iconForPath('.eslintrc.json').Icon).toBe(FileCog)
    expect(iconForPath('.env.example').Icon).toBe(FileCog)
  })

  it('should know the files that have no extension', () => {
    expect(iconForPath('Dockerfile').Icon).toBe(SiDocker)
    expect(iconForPath('deploy/Makefile').Icon).toBe(FileTerminal)
  })

  it('should treat a suffixed name as the thing it is named after', () => {
    expect(iconForPath('Dockerfile.dev').Icon).toBe(SiDocker)
  })

  it('should call a lock file a lock file whatever it ends in', () => {
    // Three of them wearing the npm mark would pull the eye to the
    // one file in the repository nobody opens.
    expect(iconForPath('package-lock.json').Icon).toBe(Lock)
    expect(iconForPath('frontend/pnpm-lock.yaml').Icon).toBe(Lock)
    expect(iconForPath('backend/poetry.lock').Icon).toBe(Lock)
    expect(iconForPath('config.json').Icon).toBe(SiJson)
  })

  it('should fall back to a plain file rather than guess', () => {
    expect(iconForPath('data/export.parquet').Icon).toBe(File)
    expect(iconForPath('LICENSE').Icon).toBe(File)
  })

  it('should not care about case', () => {
    expect(iconForPath('DOCKERFILE').Icon).toBe(SiDocker)
    expect(iconForPath('Main.PY').Icon).toBe(SiPython)
  })
})
