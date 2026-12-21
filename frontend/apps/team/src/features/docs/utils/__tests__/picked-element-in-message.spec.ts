import { describe, expect, it } from 'vitest'
import { pickedElementInMessage } from '../picked-element-in-message'

describe('pickedElementInMessage', () => {
  it('should read the element back and leave the words', () => {
    const sent = 'Make it smaller\n\nThe element it is about: div.filters · “FILTERS Period” · 1232×131 px'
    expect(pickedElementInMessage(sent)).toEqual({
      element: { selector: 'div.filters', text: 'FILTERS Period', size: '1232×131 px' },
      text: 'Make it smaller',
    })
  })

  it('should read an element that says nothing', () => {
    expect(pickedElementInMessage('Hi\n\nThe element it is about: img.logo · 40×40 px').element).toEqual({
      selector: 'img.logo',
      text: '',
      size: '40×40 px',
    })
  })

  it('should leave a message about no element as it was', () => {
    expect(pickedElementInMessage('Just words')).toEqual({ element: null, text: 'Just words' })
  })
})
