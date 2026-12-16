import { http, HttpResponse } from 'msw'

const API_URL = 'http://localhost:8000'

/** The document served for any canvas id the tests ask for. Small, but
 *  shaped like a real one: markup plus an inline script. */
export const MOCK_CANVAS_HTML =
  '<h2>Request path</h2>' +
  '<svg viewBox="0 0 100 40"><rect width="40" height="20"/></svg>' +
  '<script>console.log("canvas ready")</script>'

/** Views filed against work. Keyed by the id the test asks for, so a
 *  spec can request a sprint's views and a task's views and tell the
 *  two apart. */
export const MOCK_ATTACHMENT = {
  id: 'att-1',
  canvas: {
    id: 'canvas-1',
    title: 'Service topology',
    summary: 'How the pieces talk',
    design_width: 900,
    byte_size: 400,
    created_at: '2026-08-15T00:00:00Z',
  },
  sprint: null,
  task: null,
  attached_by_agent_slug: 'maya',
  attached_by_name: 'maya',
  created_at: '2026-08-15T00:00:00Z',
}

export const canvasHandlers = [
  http.get(`${API_URL}/api/ai/canvas-attachments/`, ({ request }) => {
    const url = new URL(request.url)
    const sprintId = url.searchParams.get('sprint_id')
    const taskId = url.searchParams.get('task_id')
    // A sprint or task with nothing filed against it, for the empty
    // case — the task side matters because the ticket page renders
    // its latest view only when one exists.
    if (sprintId === 'empty-sprint' || taskId === 'empty-task') {
      return HttpResponse.json({
        count: 0,
        next: null,
        previous: null,
        results: [],
      })
    }
    return HttpResponse.json({
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          ...MOCK_ATTACHMENT,
          sprint: sprintId ?? null,
          task: taskId ?? null,
        },
      ],
    })
  }),
  http.get(`${API_URL}/api/ai/canvases/:canvasId/`, ({ params }) =>
    HttpResponse.json({
      id: params.canvasId,
      title: 'Service topology',
      summary: 'How the pieces talk',
      html: MOCK_CANVAS_HTML,
      byte_size: MOCK_CANVAS_HTML.length,
      created_at: '2026-08-15T00:00:00Z',
    }),
  ),
]
