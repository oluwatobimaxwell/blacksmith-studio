import { projectsDisciplinesListOptions, useApiQuery } from '@blacksmith/api'

/** The disciplines a member of the project may pick, as its workspace offers them, in order. */
export function useProjectDisciplines(projectId: string) {
  return useApiQuery({ ...projectsDisciplinesListOptions({ path: { id: projectId } }), enabled: !!projectId })
}
