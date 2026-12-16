import {
  Database,
  File,
  FileArchive,
  FileCog,
  FileImage,
  FileSpreadsheet,
  FileTerminal,
  FileText,
  Lock,
  Type,
  type LucideIcon,
} from 'lucide-react'
import SiCss from '@icons-pack/react-simple-icons/icons/SiCss'
import SiDart from '@icons-pack/react-simple-icons/icons/SiDart'
import SiDjango from '@icons-pack/react-simple-icons/icons/SiDjango'
import SiDocker from '@icons-pack/react-simple-icons/icons/SiDocker'
import SiGit from '@icons-pack/react-simple-icons/icons/SiGit'
import SiGnubash from '@icons-pack/react-simple-icons/icons/SiGnubash'
import SiGo from '@icons-pack/react-simple-icons/icons/SiGo'
import SiGraphql from '@icons-pack/react-simple-icons/icons/SiGraphql'
import SiHtml5 from '@icons-pack/react-simple-icons/icons/SiHtml5'
import SiJavascript from '@icons-pack/react-simple-icons/icons/SiJavascript'
import SiJson from '@icons-pack/react-simple-icons/icons/SiJson'
import SiKotlin from '@icons-pack/react-simple-icons/icons/SiKotlin'
import SiLess from '@icons-pack/react-simple-icons/icons/SiLess'
import SiMarkdown from '@icons-pack/react-simple-icons/icons/SiMarkdown'
import SiNpm from '@icons-pack/react-simple-icons/icons/SiNpm'
import SiOpenjdk from '@icons-pack/react-simple-icons/icons/SiOpenjdk'
import SiPhp from '@icons-pack/react-simple-icons/icons/SiPhp'
import SiPython from '@icons-pack/react-simple-icons/icons/SiPython'
import SiReact from '@icons-pack/react-simple-icons/icons/SiReact'
import SiRuby from '@icons-pack/react-simple-icons/icons/SiRuby'
import SiRust from '@icons-pack/react-simple-icons/icons/SiRust'
import SiSass from '@icons-pack/react-simple-icons/icons/SiSass'
import SiSvelte from '@icons-pack/react-simple-icons/icons/SiSvelte'
import SiSwift from '@icons-pack/react-simple-icons/icons/SiSwift'
import SiToml from '@icons-pack/react-simple-icons/icons/SiToml'
import SiTypescript from '@icons-pack/react-simple-icons/icons/SiTypescript'
import SiVuedotjs from '@icons-pack/react-simple-icons/icons/SiVuedotjs'
import SiYaml from '@icons-pack/react-simple-icons/icons/SiYaml'
import { baseNameOf, extensionOf, fileNameOf } from './file-name'

type BrandIcon = typeof SiReact

/**
 * A file's icon, and which of the two families it came from.
 *
 * The two are drawn differently — Simple Icons are filled marks,
 * lucide's are stroked outlines — so the caller has to know which it
 * is to size them into one column. The discriminant is the honest way
 * to say that; the alternative is a component that guesses from the
 * shape of what it was handed.
 */
export type FileGlyph = { kind: 'brand'; Icon: BrandIcon; inInk?: boolean } | { kind: 'shape'; Icon: LucideIcon }

const brand = (Icon: BrandIcon): FileGlyph => ({ kind: 'brand', Icon })
const shape = (Icon: LucideIcon): FileGlyph => ({ kind: 'shape', Icon })

/**
 * A mark whose brand colour is black, drawn in the row's ink instead.
 *
 * Markdown, JSON, Rust, OpenJDK and Django all publish a black or
 * near-black logo, which on the dark canvas this page runs on is a
 * black square on a black ground: contrast of 1.2 against the
 * surface, so the icon is simply not there. These are monochrome
 * marks by design, so the row's own ink is the faithful rendering
 * rather than a compromise, and it works on either ground.
 */
const ink = (Icon: BrandIcon): FileGlyph => ({
  kind: 'brand',
  Icon,
  inInk: true,
})

/**
 * Which icon a file gets, from its name.
 *
 * Where a technology owns the file type, it gets that technology's
 * mark: a `.tsx` is the React atom, a `.py` is the Python coils. That
 * is the whole point of an icon in a tree — recognised before it is
 * read, so a folder of twelve files sorts itself by eye. A generic
 * page-with-code glyph on all twelve carries no more than the
 * extension already showing beside it.
 *
 * Simple Icons (`@icons-pack/react-simple-icons`) for the marks:
 * 3,000 brands as one-path components, imported one subpath at a
 * time so the bundle carries the thirty here and not the other
 * 6,876, and drawn in `currentColor` by default rather than the
 * brand hex. That last part matters — the marks stay in the row's own
 * ink, so the tree reads as one surface instead of a bag of logos,
 * and the shape does the identifying. The alternatives are the VS
 * Code Material set, which is 475kB in one bundle or a folder of SVGs
 * the bundler has to copy, and hard-coloured either way.
 *
 * lucide takes everything a technology does not own — text, images,
 * archives, spreadsheets, fonts, and the unknown file — because for
 * those the useful grouping is what kind of thing it is.
 */
const BY_EXTENSION: Record<string, FileGlyph> = {
  ts: brand(SiTypescript),
  mts: brand(SiTypescript),
  cts: brand(SiTypescript),
  tsx: brand(SiReact),
  jsx: brand(SiReact),
  js: brand(SiJavascript),
  mjs: brand(SiJavascript),
  cjs: brand(SiJavascript),
  py: brand(SiPython),
  rb: brand(SiRuby),
  go: brand(SiGo),
  rs: ink(SiRust),
  php: brand(SiPhp),
  java: ink(SiOpenjdk),
  kt: brand(SiKotlin),
  swift: brand(SiSwift),
  dart: brand(SiDart),
  vue: brand(SiVuedotjs),
  svelte: brand(SiSvelte),

  html: brand(SiHtml5),
  htm: brand(SiHtml5),
  css: brand(SiCss),
  scss: brand(SiSass),
  sass: brand(SiSass),
  less: ink(SiLess),

  json: ink(SiJson),
  jsonc: ink(SiJson),
  yml: brand(SiYaml),
  yaml: brand(SiYaml),
  toml: brand(SiToml),
  md: ink(SiMarkdown),
  mdx: ink(SiMarkdown),
  graphql: brand(SiGraphql),
  gql: brand(SiGraphql),

  sh: brand(SiGnubash),
  bash: brand(SiGnubash),
  zsh: brand(SiGnubash),

  txt: shape(FileText),
  rst: shape(FileText),
  log: shape(FileText),
  pdf: shape(FileText),

  ini: shape(FileCog),
  cfg: shape(FileCog),
  conf: shape(FileCog),

  // Grouped as pictures rather than by format: somebody scanning
  // `public/` wants the images to look like each other, and an `.svg`
  // sitting there is one of them.
  png: shape(FileImage),
  jpg: shape(FileImage),
  jpeg: shape(FileImage),
  gif: shape(FileImage),
  webp: shape(FileImage),
  avif: shape(FileImage),
  ico: shape(FileImage),
  svg: shape(FileImage),

  ttf: shape(Type),
  otf: shape(Type),
  woff: shape(Type),
  woff2: shape(Type),

  csv: shape(FileSpreadsheet),
  tsv: shape(FileSpreadsheet),
  xlsx: shape(FileSpreadsheet),

  sql: shape(Database),
  db: shape(Database),
  sqlite: shape(Database),
  sqlite3: shape(Database),

  zip: shape(FileArchive),
  gz: shape(FileArchive),
  tgz: shape(FileArchive),
  tar: shape(FileArchive),
}

/**
 * Files the name answers for, checked before the extension.
 *
 * `package.json` is npm's, not JSON's — it is the one file in the
 * folder anybody opens on purpose, and the npm mark finds it without
 * reading. Same for `manage.py`, which is the way into every Django
 * backend we scaffold.
 */
const BY_NAME: Record<string, FileGlyph> = {
  dockerfile: brand(SiDocker),
  '.dockerignore': brand(SiDocker),
  'docker-compose.yml': brand(SiDocker),
  'docker-compose.yaml': brand(SiDocker),
  'compose.yml': brand(SiDocker),
  'package.json': brand(SiNpm),
  'manage.py': ink(SiDjango),
  '.gitignore': brand(SiGit),
  '.gitattributes': brand(SiGit),
  '.gitmodules': brand(SiGit),
  '.npmrc': brand(SiNpm),
  // Reachable for the first time now the tree shows dotfiles. All
  // config by another name, so they wear the config glyph.
  '.editorconfig': shape(FileCog),
  '.prettierrc': shape(FileCog),
  '.eslintrc': shape(FileCog),
  '.babelrc': shape(FileCog),
  '.nvmrc': shape(FileCog),
  makefile: shape(FileTerminal),
  procfile: shape(FileTerminal),
  '.env': shape(FileCog),
}

const UNKNOWN = shape(File)
const LOCKED = shape(Lock)

export function iconForPath(path: string): FileGlyph {
  const name = fileNameOf(path)

  // A lock file is a lock file whatever it ends in.
  // `package-lock.json` is not something anybody reads as JSON, and
  // three of them wearing the npm mark would pull the eye to the one
  // file in the repository nobody opens.
  if (name.includes('-lock.') || name.endsWith('.lock')) return LOCKED

  return BY_NAME[name] ?? BY_NAME[baseNameOf(path)] ?? BY_EXTENSION[extensionOf(path)] ?? UNKNOWN
}
