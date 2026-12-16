import type { Agent, DutiesEnum } from '@blacksmith/api'

/** The teammate who holds a duty, such as reviewing pull requests. The
 *  backend says who holds what, so no name or role is spelled here. */
export function findDutyHolder<T extends Pick<Agent, 'duties'>>(
  team: readonly T[] | undefined,
  duty: DutiesEnum,
): T | undefined {
  return team?.find((member) => member.duties?.includes(duty))
}
