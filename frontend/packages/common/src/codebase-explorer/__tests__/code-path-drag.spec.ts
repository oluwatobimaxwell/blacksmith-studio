import { describe, expect, it, vi } from 'vitest'
import { carriesCodePath, readCodePathDrag, startCodePathDrag } from '../utils'

function transfer() {
  const data: Record<string, string> = {}
  return {
    data,
    effectAllowed: 'all',
    setData: (type: string, value: string) => {
      data[type] = value
    },
    getData: (type: string) => data[type] ?? '',
    setDragImage: vi.fn(),
    get types() {
      return Object.keys(data)
    },
  }
}

describe('code path drags', () => {
  it('should carry a path for a drop target to read back', () => {
    const dataTransfer = transfer() as unknown as DataTransfer

    startCodePathDrag(dataTransfer, { path: 'src/api', isFolder: true })

    expect(carriesCodePath(dataTransfer.types)).toBe(true)
    expect(readCodePathDrag(dataTransfer)).toEqual({ path: 'src/api', isFolder: true })
  })

  it('should carry the path as plain text for anywhere else', () => {
    const dataTransfer = transfer() as unknown as DataTransfer

    startCodePathDrag(dataTransfer, { path: 'src/app.ts', isFolder: false })

    expect(dataTransfer.getData('text/plain')).toBe('src/app.ts')
  })

  it('should read nothing from a drag that carries no path', () => {
    expect(readCodePathDrag(transfer() as unknown as DataTransfer)).toBeNull()
  })
})
