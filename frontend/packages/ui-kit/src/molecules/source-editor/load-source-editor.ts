/** Monaco and the editor around it, fetched once: by `SourceEditor`, or ahead of it by `preloadSourceEditor`. */
export const loadSourceEditor = () => import('./components/monaco-source-editor')

/** Start fetching the editor before one opens, where one is about to: a file that can be edited, say. */
export function preloadSourceEditor(): void {
  void loadSourceEditor()
}
