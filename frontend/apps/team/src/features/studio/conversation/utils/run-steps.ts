import type { TaskRun } from '@blacksmith/api'
import type { WorkStep } from '@blacksmith/common'
import { asSteps } from '@/api/ws-v2'

const read = new WeakMap<TaskRun, readonly WorkStep[]>()

/** A run's steps in order, read once for each copy of the run. A step arriving replaces only the run it is for, so
 *  every other run hands back the same steps, and what was read off them can be kept by them. */
export function runSteps(run: TaskRun): readonly WorkStep[] {
  let steps = read.get(run)
  if (!steps) {
    steps = asSteps(run.steps).sort((a, b) => a.seq - b.seq)
    read.set(run, steps)
  }
  return steps
}
