import { useDisciplines } from '@/api/hooks/disciplines'
import { useDisciplineActions } from './use-discipline-actions'
import { useDisciplineForm } from './use-discipline-form'

/** The disciplines drawer: the workspace's own disciplines and the built-in ones, the form for its own, and what each row does. */
export function useDisciplinesDrawer(workspaceId: string) {
  const { data, isLoading } = useDisciplines(workspaceId)
  const disciplines = data ?? []
  return {
    isLoading,
    custom: disciplines.filter((discipline) => discipline.is_custom),
    builtIn: disciplines.filter((discipline) => !discipline.is_custom),
    /** The discipline people are given when theirs is deleted, by name. */
    fallbackLabel: disciplines.find((discipline) => discipline.is_fallback)?.label ?? 'Other',
    form: useDisciplineForm(workspaceId),
    actions: useDisciplineActions(workspaceId),
  }
}
