/** A dialog's action that closes it first, so what the action opens is not hidden behind it; nothing for no action. */
export function closeThen(onClose: () => void, act?: () => void): (() => void) | undefined {
  return (
    act &&
    (() => {
      onClose()
      act()
    })
  )
}
