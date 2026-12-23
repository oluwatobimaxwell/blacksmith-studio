/** A limit box's text as a limit: none when emptied, else a whole number from 1. */
export const limitFromInput = (text: string, number: number): number | null =>
  text === '' || Number.isNaN(number) ? null : Math.max(1, number)
