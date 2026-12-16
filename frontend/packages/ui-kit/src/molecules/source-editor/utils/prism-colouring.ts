import type * as Monaco from 'monaco-editor'
import { Prism } from 'prism-react-renderer'
import { toCodeViewerLanguage, type CodeViewerLanguage } from '../../code-viewer'
import { prismSemanticTokens, SEMANTIC_LEGEND } from './prism-semantic-tokens'

/**
 * Monaco coloured by Prism, the viewer's highlighter, rather than by its own grammars: every file's tokens come from
 * the same tokenizer and the same palette as in `CodeViewer`, so a file looks the same read and edited.
 *
 * Which Prism language a file is read as is the one its editor was given (`colourAs`), as the viewer was; a model
 * nobody named falls back to Monaco's language id. Prism reads the whole file each time Monaco asks, after a pause in
 * typing, so a file past `PRISM_MAX_CHARS`, or one Prism has no grammar for, is left to Monaco's own grammars, which
 * colour line by line.
 */
const PRISM_MAX_CHARS = 200_000

interface Colouring {
  language: CodeViewerLanguage
  /** Settles once the model's colours have been worked out, or left to Monaco. */
  coloured: Promise<void>
  settle: () => void
}

const colourings = new Map<string, Colouring>()

/** Read the model at `uri` as `language`, from an editor about to open it: its colours are to be worked out again. */
export function colourAs(uri: string, language: CodeViewerLanguage): void {
  let settle = () => undefined as void
  const coloured = new Promise<void>((resolve) => (settle = resolve))
  colourings.set(uri, { language, coloured, settle })
}

/** Settles once the model at `uri` has its colours, so an editor can be shown already coloured. */
export function whenColoured(uri: string): Promise<void> {
  return colourings.get(uri)?.coloured ?? Promise.resolve()
}

export function registerPrismColouring(monaco: typeof Monaco): void {
  const provider: Monaco.languages.DocumentSemanticTokensProvider = {
    getLegend: () => SEMANTIC_LEGEND,
    provideDocumentSemanticTokens: (model) => {
      const colouring = colourings.get(model.uri.toString())
      const language = colouring?.language ?? toCodeViewerLanguage(model.getLanguageId())
      const byPrism = Boolean(Prism.languages[language]) && model.getValueLength() <= PRISM_MAX_CHARS
      const data = byPrism ? prismSemanticTokens(model.getValue(), language) : null
      queueMicrotask(() => colouring?.settle())
      return data ? { data } : null
    },
    releaseDocumentSemanticTokens: () => undefined,
  }
  for (const { id } of monaco.languages.getLanguages())
    monaco.languages.registerDocumentSemanticTokensProvider(id, provider)
}
