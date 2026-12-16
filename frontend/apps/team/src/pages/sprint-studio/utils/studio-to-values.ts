import type { SprintStudio } from '@blacksmith/api'
import type { SprintFormValues } from './sprint-form-values'

/** The sprint as saved, as the plan holds it: a saved task's key is its id. */
export function studioToValues(studio: SprintStudio): SprintFormValues {
  return {
    name: studio.name,
    startDate: studio.start_date,
    endDate: studio.end_date,
    goal: studio.goal,
    brief: studio.brief,
    tasks: studio.tasks.map((task) => ({
      key: task.id,
      id: task.id,
      code: task.code,
      status: task.status,
      title: task.title,
      description: task.description,
      priority: task.priority,
      domain: task.domain,
      assigneeUserId: task.assignee_user,
      dependsOn: task.depends_on,
    })),
  }
}
