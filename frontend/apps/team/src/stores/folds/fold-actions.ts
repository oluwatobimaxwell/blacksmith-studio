import { useFoldsStore } from './folds-store'

/** Folding a section shut or opening it again, from anywhere. */
export const foldActions = {
  toggle: (key: string) =>
    useFoldsStore.setState(({ folded: { [key]: was, ...others } }) => ({
      folded: was ? others : { ...others, [key]: true },
    })),
}
