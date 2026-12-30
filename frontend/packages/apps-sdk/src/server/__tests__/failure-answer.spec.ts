import { StudioError } from '../../protocol/studio-error'
import { RouteRefusal } from '../route-refusal'
import { failureAnswer } from '../utils'

describe('failureAnswer', () => {
  it('should answer a route’s refusal as it said it', () => {
    expect(failureAnswer(new RouteRefusal(400, 'Write a note first.'))).toEqual({
      status: 400,
      detail: 'Write a note first.',
    })
  })

  it('should pass on Studio’s refusal with its reason, so the developer sees what to fix', () => {
    const refused = new StudioError(403, { detail: 'This app was not given "email:send".' })
    expect(failureAnswer(refused)).toEqual({ status: 403, detail: 'This app was not given "email:send".' })
    expect(failureAnswer(new StudioError(429, { detail: 'Try again tomorrow.' })).status).toBe(429)
  })

  it('should answer 502 when Studio refuses the app’s own key or fails', () => {
    expect(failureAnswer(new StudioError(401, { detail: 'Bad token.' })).status).toBe(502)
    expect(failureAnswer(new StudioError(500, null)).status).toBe(502)
  })

  it('should keep anything else to the backend’s log', () => {
    expect(failureAnswer(new Error('secret path /srv/x'))).toEqual({ status: 500, detail: 'The app failed to answer.' })
  })
})
