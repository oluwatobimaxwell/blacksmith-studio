import { forcedColorMode } from '@blacksmith/ui-kit/theme'

describe('apps-ui', () => {
  it("should keep Studio's colour mode and never store one", () => {
    const manager = forcedColorMode('dark')
    manager.set('light')

    expect(manager.get()).toBe('dark')
  })
})
