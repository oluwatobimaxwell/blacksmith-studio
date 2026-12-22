import type { BoardLaneId } from '@/shared/utils/task-lanes'

/** What an empty lane says, in a few words: what its being empty means. The lane's name keeps the longer meaning in
 *  its tooltip. */
export const LANE_EMPTY_LINES: Record<BoardLaneId, string> = {
  todo: 'Nothing waiting to start.',
  in_progress: 'Nobody is on a task right now.',
  blocked: 'Nothing is stuck.',
  in_review: 'No pull request waits for a review.',
  qa: 'Nothing is being tested.',
  design_review: 'Nothing waits for a design check.',
  done: 'Nothing finished yet.',
}
