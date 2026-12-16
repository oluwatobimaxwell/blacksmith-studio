import { describe, expect, it } from 'vitest'
import { fixGroups } from '@/features/security'
import { finding } from '@/features/security/__tests__/fixtures'
import { postureGrade } from '../posture-grade'

describe('postureGrade', () => {
  it('should grade by the worst thing open and name the fix that raises it', () => {
    const groups = fixGroups([finding({ severity: 'critical', package: 'tinypool' }), finding({ package: 'vite' })])

    expect(postureGrade({ critical: 1, high: 1, medium: 0, low: 0 }, groups)).toMatchObject({
      letter: 'D',
      reason: '1 critical issue open',
      next: 'Upgrading tinypool is the biggest step up.',
    })
    expect(postureGrade({ critical: 0, high: 0, medium: 0, low: 2 }, []).letter).toBe('A')
  })
})
