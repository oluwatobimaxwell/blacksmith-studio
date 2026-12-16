import { Alert } from '@blacksmith/ui-kit'

/** Said on a project that was set up for learning, where AI teammates
 *  cannot be put on tickets whatever these switches say. */
export function LearningProjectNote() {
  return (
    <Alert intent="info" title="This project was set up for learning">
      The agent only works on team projects. You can still change these settings, but no ticket here can go to the
      agent.
    </Alert>
  )
}
