import { describe, expect, it } from 'vitest'
import type { AppPublish } from '@blacksmith/api'
import { publishStatus } from '../publish-status'

const publish = (state: AppPublish['state'], message = ''): AppPublish =>
  ({ id: 'p1', version: '1.0.1', state, message, by: 'Ada', created_at: '', ended_at: null }) as AppPublish

describe('publishStatus', () => {
  it('should say nothing before the first publish', () => {
    expect(publishStatus(null)).toBeNull()
  })

  it('should say a publish is under way, landed, or why it was turned down', () => {
    expect(publishStatus(publish('building'))).toEqual({
      intent: 'info',
      text: 'Publishing 1.0.1. It takes about a minute.',
    })
    expect(publishStatus(publish('published'))?.intent).toBe('success')
    expect(publishStatus(publish('refused', 'acme.roadmap 1.0.1 is already uploaded.'))).toEqual({
      intent: 'danger',
      text: 'acme.roadmap 1.0.1 is already uploaded.',
    })
    expect(publishStatus(publish('failed'))?.text).toBe("1.0.1 wasn't published.")
  })
})
