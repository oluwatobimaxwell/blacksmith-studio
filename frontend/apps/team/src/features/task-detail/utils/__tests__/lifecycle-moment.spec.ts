import { describe, expect, it } from 'vitest'
import { lifecycleMoment } from '../lifecycle-moment'

describe('lifecycleMoment', () => {
  it('should name the stage a run entered or left', () => {
    expect(lifecycleMoment({ moment: 'entered', stage: 'build' })).toBe('Entering Build')
    expect(lifecycleMoment({ moment: 'left', stage: 'test' })).toBe('Leaving Test')
  })
})
