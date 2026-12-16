import type { BoardLaneId } from '@/shared/utils/task-lanes'

/**
 * What each column of a sprint board actually means on a real team.
 *
 * The lane names are trade vocabulary — "in review" and "blocked"
 * carry working conventions that nobody states out loud because
 * everyone already knows them. These sentences say the convention, not
 * the mechanic: what the state implies about who is waiting on whom,
 * and what the person reading it should do next.
 */
export const LANE_MEANINGS: Record<BoardLaneId, string> = {
  todo:
    'Agreed for this sprint, not started. Drag one into In progress ' +
    'when you pick it up so the team can see it is yours.',
  in_progress:
    'Being worked on right now. Keep this column short — one task at a ' + 'time finishes faster than three at once.',
  blocked:
    'Stuck on something you cannot clear alone. Say what you are ' +
    'waiting on in the task thread; a blocker nobody knows about ' +
    'stays a blocker.',
  in_review:
    'A pull request is open and waiting on a teammate to read it. ' +
    'Waiting is normal — start your next task rather than sitting on ' +
    'this one.',
  qa: 'The code is approved and a person is running its test cases. It ' + 'moves on by itself once every case passes.',
  design_review:
    'Tested and working; a person is checking how it looks. Approved, ' + 'it waits here for its owner to accept it.',
  done: 'Merged and finished. Nothing left to do here.',
}
