import type { TaskStatusEnum } from '@blacksmith/api'

const JOIN = '->'

/** One route between two stages, as edges and moves name it. */
export function routeKey(from: TaskStatusEnum, to: TaskStatusEnum): string {
  return `${from}${JOIN}${to}`
}

/** The two stages a route joins, from its key. */
export function routeEnds(key: string): [TaskStatusEnum, TaskStatusEnum] {
  const [from, to] = key.split(JOIN)
  return [from as TaskStatusEnum, to as TaskStatusEnum]
}
