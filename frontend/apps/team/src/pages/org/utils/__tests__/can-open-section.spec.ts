import { describe, expect, it } from 'vitest'
import { canOpenSection } from '../can-open-section'
import { ORG_SECTIONS } from '../sections'

const section = (slug: string) => ORG_SECTIONS.find((each) => each.slug === slug)!

describe('canOpenSection', () => {
  it('should open a section to whoever has its capability, and its overview to all', () => {
    expect(canOpenSection(section('members'), () => false)).toBe(false)
    expect(canOpenSection(section('members'), () => true)).toBe(true)
    expect(canOpenSection(section('overview'), () => false)).toBe(true)
  })
})
