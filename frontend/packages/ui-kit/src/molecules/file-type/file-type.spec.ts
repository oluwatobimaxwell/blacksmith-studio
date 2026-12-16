import { describe, expect, it } from 'vitest'
import { fileTypeOf } from './file-type'

describe('fileTypeOf', () => {
  it('should know a file by its extension', () => {
    expect(fileTypeOf('deck.pdf').label).toBe('PDF')
    expect(fileTypeOf('brief.DOCX').label).toBe('Word')
    expect(fileTypeOf('numbers.xlsx').label).toBe('Spreadsheet')
    expect(fileTypeOf('pitch.pptx').label).toBe('Slides')
  })

  it('should fall back on the media type when the name says nothing', () => {
    expect(fileTypeOf('screenshot', 'image/png').key).toBe('image')
  })

  it('should call anything else a file', () => {
    expect(fileTypeOf('blob', 'application/octet-stream')).toMatchObject({ key: 'other', label: 'File' })
  })
})
