import { useFoldsStore } from './folds-store'

/** Whether a section is folded shut, redrawing only it as that changes. */
export function useFolded(key: string): boolean {
  return useFoldsStore((state) => state.folded[key] === true)
}
