import { sprintPace, type SprintBurnup } from '@/shared/utils'

/** How far the sprint's work has come against its days, in a line: "3 of 28 done, 45% of the time gone". */
export function sprintPaceLine(burnup: SprintBurnup | null, done: number, total: number): string {
  const work = total ? `${done} of ${total} done` : 'No tasks yet'
  return burnup ? `${work}, ${Math.round(sprintPace(burnup).time * 100)}% of the time gone` : work
}
