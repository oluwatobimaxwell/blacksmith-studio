import type { OverridesDraft } from './environment-overrides-draft'

/** The groups the Configuration tab is laid out in, each a card of its own. */
export type OverrideSection = 'compose' | 'services' | 'rollout'

const filled = (value: string) => !!value.trim()

/** Whether a group sets anything of its own, or follows the project's. */
export function isSectionSet(draft: OverridesDraft, section: OverrideSection): boolean {
  switch (section) {
    case 'compose':
      return filled(draft.composeFile) || draft.composeFiles.some((each) => filled(each.path))
    case 'services':
      return (
        draft.webServices.length > 0 ||
        draft.services.some(
          (row) =>
            filled(row.replicas) || filled(row.cpus) || filled(row.memory) || row.ports !== null || row.autoPorts,
        )
      )
    case 'rollout':
      return filled(draft.parallelism) || filled(draft.delay) || !!draft.rollback || filled(draft.healthWait)
  }
}

/** A group put back to the project's: every field of it emptied. */
export function clearedSection(draft: OverridesDraft, section: OverrideSection): Partial<OverridesDraft> {
  switch (section) {
    case 'compose':
      return { composeFile: '', composeFiles: [] }
    case 'services':
      return {
        webServices: [],
        services: draft.services.map((row) => ({
          name: row.name,
          replicas: '',
          cpus: '',
          memory: '',
          ports: null,
          autoPorts: false,
        })),
      }
    case 'rollout':
      return { parallelism: '', delay: '', rollback: '', healthWait: '' }
  }
}
