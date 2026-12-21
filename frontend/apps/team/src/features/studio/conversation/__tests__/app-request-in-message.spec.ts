import { describe, expect, it } from 'vitest'
import { appAskMessage } from '../../apps/utils/app-ask-message'
import { appRequestInMessage } from '../utils/app-request-in-message'

describe('appRequestInMessage', () => {
  it('should read back the app appAskMessage named, and the request', () => {
    const app = { name: 'Business Dashboard', key: 'vapaus.store-dashboard' }
    expect(appRequestInMessage(appAskMessage(app, 'Make the filters smaller'))).toEqual({
      app,
      text: 'Make the filters smaller',
    })
  })

  it('should leave a message about no app as it was', () => {
    expect(appRequestInMessage('In the app, things')).toEqual({ app: null, text: 'In the app, things' })
  })
})
