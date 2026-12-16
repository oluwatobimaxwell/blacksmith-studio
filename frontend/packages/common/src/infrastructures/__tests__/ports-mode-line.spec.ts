import { describe, expect, it } from 'vitest'
import { ownPortPreview, portsModeLine } from '../utils/ports-mode-line'

describe('portsModeLine', () => {
  it('should say where its ports come from and which they are, in one line', () => {
    expect(portsModeLine('auto', [{ server: 'Given at deploy', container: 5173 }])).toBe(
      'Automatic: given at deploy → 5173',
    )
    expect(
      portsModeLine('file', [
        { server: '8000', container: 8000 },
        { server: '9000', container: 9000 },
      ]),
    ).toBe('As the Compose file says: 8000 → 8000, 9000 → 9000')
    expect(portsModeLine('own', [])).toBe('Set here: none')
  })

  it('should take only its own rows with a server port', () => {
    expect(
      ownPortPreview([
        { published: ' 9100 ', target: '8000' },
        { published: '', target: '80' },
      ]),
    ).toEqual([{ server: '9100', container: 8000 }])
  })
})
