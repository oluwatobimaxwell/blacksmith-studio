export interface FilterOption {
  /** Empty for the choice that filters nothing. */
  value: string
  /** In the menu. */
  label: string
  /** On the chip, when the menu's words are too long for it. */
  short?: string
}
