import { appScreenErrorOf, screenErrorOf } from '../app-screen-error'

describe('app screen errors', () => {
  it('should read what was thrown as an error to tell Studio of', () => {
    const error = screenErrorOf(new Error('No tickets'), true)
    expect(error).toMatchObject({ message: 'No tickets', isShown: true })
    expect(screenErrorOf('Gone', false)).toEqual({ message: 'Gone', stack: '', isShown: false })
  })

  it('should keep what a screen told of to bounded text, and drop one with no message', () => {
    const told = appScreenErrorOf({ message: `  ${'x'.repeat(600)}  `, stack: 42, isShown: 'yes' })
    expect(told).toEqual({ message: 'x'.repeat(500), stack: '', isShown: false })
    expect(appScreenErrorOf({ message: '' })).toBeNull()
    expect(appScreenErrorOf(null)).toBeNull()
  })
})
