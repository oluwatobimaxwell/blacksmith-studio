/** The labels of the options whose values are chosen, in the options' own order. */
export function chosenLabels(options: { value: string; label: string }[], chosen: string[]): string[] {
  return options.filter((option) => chosen.includes(option.value)).map((option) => option.label)
}
