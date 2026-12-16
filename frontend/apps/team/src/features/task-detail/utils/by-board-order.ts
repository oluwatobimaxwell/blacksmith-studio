import type { Task } from '@blacksmith/api'

/** A sprint's tasks in the order its board shows them. */
export const byBoardOrder = (tasks: readonly Task[]): Task[] => [...tasks].sort((a, b) => a.order - b.order)
