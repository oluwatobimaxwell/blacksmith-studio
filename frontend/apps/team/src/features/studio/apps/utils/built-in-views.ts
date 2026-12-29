import { lazy } from 'react'

/* Each built-in tab's view, loaded the first time its tab is shown rather than with the studio: a chat opens with none
 * of them, and most are never opened in a given chat. */

export const CodeView = lazy(() => import('../../code/components/code-view').then((m) => ({ default: m.CodeView })))
export const ProjectCodeView = lazy(() =>
  import('../../code/components/project-code-view').then((m) => ({ default: m.ProjectCodeView })),
)
export const PreviewView = lazy(() =>
  import('../../design/components/preview/preview-view').then((m) => ({ default: m.PreviewView })),
)
export const DesignView = lazy(() =>
  import('../../design/components/view/design-view').then((m) => ({ default: m.DesignView })),
)
export const ChangesView = lazy(() =>
  import('../../review/components/changes/changes-view').then((m) => ({ default: m.ChangesView })),
)
export const ReviewsView = lazy(() =>
  import('../../review/components/reviews-view').then((m) => ({ default: m.ReviewsView })),
)
export const ReviewerView = lazy(() =>
  import('../../review/components/reviewer-view').then((m) => ({ default: m.ReviewerView })),
)
export const TestCasesView = lazy(() =>
  import('../../qa/components/tests/test-cases-view').then((m) => ({ default: m.TestCasesView })),
)
export const TicketsView = lazy(() =>
  import('../../tickets/components/tickets-view').then((m) => ({ default: m.TicketsView })),
)
export const SecurityView = lazy(() =>
  import('../../security/components/security-view').then((m) => ({ default: m.SecurityView })),
)
export const ArtifactsView = lazy(() =>
  import('../../artifacts/components/artifacts-view').then((m) => ({ default: m.ArtifactsView })),
)
export const InfrastructuresView = lazy(() =>
  import('../../infrastructures/components/infrastructures-view').then((m) => ({ default: m.InfrastructuresView })),
)
