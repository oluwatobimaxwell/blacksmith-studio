import { describe, expect, it } from 'vitest'
import { describeHiddenLanes } from '../describe-hidden-lanes'

const labels = ['To do', 'In progress', 'In review', 'Blocked', 'Done']

describe('describeHiddenLanes', () => {
  it('should name the last two lanes when the board is scrolled to the start', () => {
    expect(describeHiddenLanes(labels, false, true)).toBe('Blocked and Done are further right')
  })

  it('should name the first two lanes when the board is scrolled to the end', () => {
    expect(describeHiddenLanes(labels, true, false)).toBe('To do and In progress are back to the left')
  })

  it('should say both sides when the board is scrolled to the middle', () => {
    expect(describeHiddenLanes(labels, true, true)).toBe('More columns either side')
  })

  it('should agree the verb with a single lane', () => {
    expect(describeHiddenLanes(['Done'], false, true)).toBe('Done is further right')
  })
})
