import type { ChatCardStatusProps } from '@blacksmith/ui-kit'

/** A line's standing while the stage box over the composer shows its work: one loader for one agent, the box's, so a
 *  line it stands for loses its under-way standing and keeps only how it ended or failed. */
export function standingBesideBox(standing: ChatCardStatusProps | null, isInBox: boolean): ChatCardStatusProps | null {
  return isInBox && standing?.isWorking ? null : standing
}
