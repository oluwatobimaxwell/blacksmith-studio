import { afterEach, describe, expect, it } from 'vitest'
import { elementSelector } from './element-selector'

afterEach(() => document.body.replaceChildren())

describe('elementSelector', () => {
  it('should name an element by its test id or id when either is unique', () => {
    document.body.innerHTML = '<form id="login"><button data-testid="submit">Go</button></form>'

    expect(elementSelector(document.querySelector('button')!)).toBe('[data-testid="submit"]')
    expect(elementSelector(document.querySelector('form')!)).toBe('#login')
  })

  it('should tell alike siblings apart, and stop as soon as the selector finds only the element', () => {
    document.body.innerHTML = '<main id="shop"><ul><li class="item card">A</li><li class="item card">B</li></ul></main>'
    const second = document.querySelectorAll('li')[1]!

    expect(elementSelector(second)).toBe('li.item.card:nth-of-type(2)')
  })

  it('should climb to a named ancestor when the element alone is not enough', () => {
    document.body.innerHTML = '<nav id="top"><a>Home</a></nav><footer><a>Home</a></footer>'
    const link = document.querySelector('nav a')!

    const selector = elementSelector(link)

    expect(selector).toBe('#top > a')
    expect(document.querySelector(selector)).toBe(link)
  })

  it('should quote an id that is not a plain name', () => {
    document.body.innerHTML = '<div id="1:radix"></div>'

    expect(elementSelector(document.querySelector('div')!)).toBe('[id="1:radix"]')
  })
})
