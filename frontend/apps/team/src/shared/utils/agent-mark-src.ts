import { THE_AGENT } from './the-agent'
import { THE_REVIEWER } from './the-reviewer'

/** Each mark of ours, and the same mark moving. */
const ANIMATED: Readonly<Record<string, string>> = {
  [THE_AGENT.avatarUrl]: THE_AGENT.animatedAvatarUrl,
  [THE_REVIEWER.avatarUrl]: THE_REVIEWER.animatedAvatarUrl,
}

/** A face's picture, the agent's or the reviewer's mark swapped for its animated one while `isAnimated`; anyone
 *  else's as it is. */
export function agentMarkSrc(src: string | undefined, isAnimated: boolean): string | undefined {
  return (isAnimated && src && ANIMATED[src]) || src
}
