import { describe, expect, it } from 'vitest'
import { sizeRefusal } from './size-refusal'

const MB = 1024 * 1024

function fileOf(name: string, type: string, size: number): File {
  const file = new File([''], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('sizeRefusal', () => {
  const caps = { maxFileSize: 20 * MB, maxImageSize: 10 * MB }

  it('should refuse a picture over the picture cap', () => {
    expect(sizeRefusal(fileOf('shot.png', 'image/png', 11 * MB), caps)).toBe(
      'shot.png is larger than 10 MB. Send a smaller picture, or a cropped one.',
    )
  })

  it('should take another file that size, under the file cap', () => {
    expect(sizeRefusal(fileOf('build.log', 'text/plain', 11 * MB), caps)).toBeNull()
  })

  it('should refuse any file over the file cap', () => {
    expect(sizeRefusal(fileOf('dump.zip', 'application/zip', 21 * MB), caps)).toBe('dump.zip is larger than 20 MB.')
  })
})
