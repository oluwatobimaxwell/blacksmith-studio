/** A sprint's code, as every surface writes it: S01. */
export function sprintCode(sprintNumber: number): string {
  return `S${String(sprintNumber).padStart(2, '0')}`
}
