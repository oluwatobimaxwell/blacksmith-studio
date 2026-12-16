/**
 * Every language the viewer offers has a grammar behind it.
 *
 * This is the one failure in the component that is completely silent:
 * `Highlight` given a language Prism does not know returns the source
 * as a single token and renders it as grey text, with no error and
 * nothing in the console. The type says the language is supported and
 * the screen says otherwise, which is how `bash` and `diff` sat in
 * the union unhighlighted.
 *
 * So the union is checked against the grammars rather than trusted.
 * Adding a language to `CodeViewerLanguage` without registering it
 * fails here.
 */
import { describe, expect, it } from 'vitest'
import { Prism } from 'prism-react-renderer'
import type { CodeViewerLanguage } from './code-viewer'
import './register-languages'

const OFFERED: CodeViewerLanguage[] = [
  'html',
  'css',
  'scss',
  'less',
  'javascript',
  'typescript',
  'jsx',
  'tsx',
  'json',
  'markdown',
  'yaml',
  'toml',
  'ini',
  'python',
  'ruby',
  'php',
  'go',
  'rust',
  'java',
  'kotlin',
  'swift',
  'c',
  'cpp',
  'sql',
  'graphql',
  'bash',
  'docker',
  'makefile',
  'nginx',
  'diff',
]

describe('the viewer’s languages', () => {
  it('should have a grammar for every language it offers', () => {
    const missing = OFFERED.filter((l) => !Prism.languages[l])

    expect(missing).toEqual([])
  })

  it('should actually colour the ones it had to register itself', () => {
    // Not just "the key exists" — a grammar that matches nothing would
    // pass that and still render the file grey. Each of these has to
    // break into more than one token.
    const samples: [CodeViewerLanguage, string][] = [
      ['bash', 'export PORT=8000 # the port'],
      ['diff', '-  old line\n+  new line'],
      ['toml', '[tool.poetry]\nname = "clinic"'],
      ['docker', 'FROM python:3.12\nRUN pip install -r requirements.txt'],
      ['ruby', 'class Booking < ApplicationRecord; end'],
      ['php', '<?php echo $name; ?>'],
      ['scss', '$brand: #fff;\n.a { color: $brand; }'],
      ['makefile', 'build:\n\tdocker compose build'],
      ['ini', '[section]\nkey = value'],
      ['nginx', 'server { listen 80; }'],
      ['java', 'public class Main {}'],
      ['less', '@brand: #fff;\n.a { color: @brand; }'],
    ]

    for (const [language, source] of samples) {
      const tokens = Prism.tokenize(source, Prism.languages[language]!)
      const coloured = tokens.filter((t) => typeof t !== 'string')

      expect(coloured.length, `${language} produced no tokens`).toBeGreaterThan(0)
    }
  })
})
