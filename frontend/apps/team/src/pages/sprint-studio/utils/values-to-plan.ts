import type { StudioPlanRequest } from '@blacksmith/api'
import type { SprintFormValues } from './sprint-form-values'

/** The plan's values as the save takes them: the whole sprint, every task in order. */
export function valuesToPlan(values: SprintFormValues): StudioPlanRequest {
  return {
    name: values.name.trim(),
    goal: values.goal.trim(),
    brief: values.brief.trim(),
    start_date: values.startDate,
    end_date: values.endDate,
    tasks: values.tasks.map((task) => ({
      key: task.key,
      id: task.id ?? null,
      title: task.title.trim(),
      description: task.description.trim(),
      priority: task.priority,
      domain: task.domain,
      assignee_user: task.assigneeUserId,
      depends_on: task.dependsOn,
    })),
  }
}
