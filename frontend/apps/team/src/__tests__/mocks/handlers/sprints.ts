import { http, HttpResponse } from 'msw'
import { paginated } from '../fixtures'
import { getMockState } from '../state'

const API_URL = 'http://localhost:8000'

/** Sprints come from mock state (none by default); tasks and activity
 *  are always empty. */
export const sprintHandlers = [
  http.get(`${API_URL}/api/sprints/`, ({ request }) => {
    const status = new URL(request.url).searchParams.get('status')
    const sprints = getMockState().sprints.filter((sprint) => !status || sprint.status === status)
    return HttpResponse.json(paginated(sprints))
  }),
  http.get(`${API_URL}/api/sprints/:id/activity/`, () => HttpResponse.json(paginated([]))),
  http.get(`${API_URL}/api/tasks/`, () => HttpResponse.json(paginated(getMockState().tasks))),
  http.get(`${API_URL}/api/tasks/mine/`, () => HttpResponse.json(paginated([]))),
  // Nobody working, by default. A spec about the working bar
  // overrides this with the runs it wants.
  http.get(`${API_URL}/api/tasks/projects/:projectId/active-runs`, ({ params }) =>
    HttpResponse.json({ project_id: params.projectId, runs: [] }),
  ),
  // No review rounds unless a spec serves its own. The Reviews tab
  // asks for these on every task page, so an unhandled request here
  // would fail specs that have nothing to do with reviews.
  http.get(`${API_URL}/api/tasks/:id/reviews/`, () => HttpResponse.json([])),
]
