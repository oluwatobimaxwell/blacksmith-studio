import { Args } from '../args/args.js'
import { CliError } from '../cli-error.js'

describe('Args', () => {
  it('should read the command, positionals, flags and switches', () => {
    const args = Args.parse(
      ['upload', 'my-app', '--grant', 'a:read', '--grant=b:change', '--grant-optional'],
      new Set(['grant-optional']),
    )

    expect(args.command).toBe('upload')
    expect(args.positionals).toEqual(['my-app'])
    expect(args.all('grant')).toEqual(['a:read', 'b:change'])
    expect(args.has('grant-optional')).toBe(true)
    expect(args.flag('missing')).toBeUndefined()
  })

  it('should default to help', () => {
    expect(Args.parse([]).command).toBe('help')
  })

  it('should refuse a flag without its value', () => {
    expect(() => Args.parse(['login', '--server'])).toThrow(CliError)
  })
})
