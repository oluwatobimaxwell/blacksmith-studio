import { describe, expect, it } from 'vitest'
import { elementComponent } from './element-component'

function withFiber(fiber: object): Element {
  const element = document.createElement('button')
  Object.assign(element, { __reactFiber$abc: fiber })
  return element
}

describe('elementComponent', () => {
  it('should name the nearest component that drew the element', () => {
    function SignInForm() {}
    const element = withFiber({ type: 'button', return: { type: 'form', return: { type: SignInForm, return: null } } })

    expect(elementComponent(element)).toBe('SignInForm')
  })

  it('should say nothing for a page with no React, or whose names were shortened away', () => {
    function a() {}

    expect(elementComponent(document.createElement('div'))).toBe('')
    expect(elementComponent(withFiber({ type: a, return: null }))).toBe('')
  })
})
