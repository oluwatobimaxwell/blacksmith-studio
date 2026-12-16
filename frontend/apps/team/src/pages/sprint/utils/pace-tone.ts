import { sprintStatusDot, type SprintStatusInfo } from '@/shared/utils'

/** The colour a sprint's work bar takes from its status: its status's own, green while it has none. */
export function paceTone(status: SprintStatusInfo): 'success' | 'warning' | 'danger' {
  return sprintStatusDot(status) ?? 'success'
}
