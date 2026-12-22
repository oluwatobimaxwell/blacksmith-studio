import type { ContainerGroup } from './machine-containers'

/** How many of a group's containers run, "2 of 3 running", and whether any is not. */
export function containerGroupRunning(group: ContainerGroup): { text: string; isShort: boolean } {
  return {
    text: `${group.running} of ${group.containers.length} running`,
    isShort: group.running < group.containers.length,
  }
}
