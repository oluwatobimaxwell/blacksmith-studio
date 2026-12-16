import type { editor } from 'monaco-editor'

/** Brackets in the viewer's punctuation colour, not by depth. Colouring by depth is the model's to turn off in
 *  standalone Monaco: the editor option of the same name leaves it on. */
export function plainBrackets(model: editor.ITextModel | null | undefined): void {
  model?.updateOptions({ bracketColorizationOptions: { enabled: false, independentColorPoolPerBracketType: false } })
}
