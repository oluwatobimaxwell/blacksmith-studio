/** The most a stage may hold, as the server allows (`FlowSettings.MAX_LIMIT`). */
export const MAX_FLOW_LIMIT = 99

/** A limit box's text as a limit: none when emptied, else a whole number from 1 to `MAX_FLOW_LIMIT`. */
export const limitFromInput = (text: string, number: number): number | null =>
  text === '' || Number.isNaN(number) ? null : Math.min(MAX_FLOW_LIMIT, Math.max(1, number))
