import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchAddress } from './watch-address'

function pageAt(href: string, navigation?: EventTarget) {
  return { location: { href }, navigation, setInterval, clearInterval } as unknown as Window & {
    location: { href: string }
  }
}

describe('watchAddress', () => {
  afterEach(() => vi.useRealTimers())

  it('should call back when the Navigation API says the entry changed, once per address', () => {
    const navigation = new EventTarget()
    const page = pageAt('https://staging.example.com/', navigation)
    const onChange = vi.fn()
    const stop = watchAddress(page, onChange)

    page.location.href = 'https://staging.example.com/cart'
    navigation.dispatchEvent(new Event('currententrychange'))
    navigation.dispatchEvent(new Event('currententrychange'))
    stop()
    page.location.href = 'https://staging.example.com/after'
    navigation.dispatchEvent(new Event('currententrychange'))

    expect(onChange.mock.calls).toEqual([['https://staging.example.com/cart']])
  })

  it('should look at the address often where the browser has no Navigation API', () => {
    vi.useFakeTimers()
    const page = pageAt('https://staging.example.com/')
    const onChange = vi.fn()
    watchAddress(page, onChange)

    page.location.href = 'https://staging.example.com/#settings'
    vi.advanceTimersByTime(1000)

    expect(onChange.mock.calls).toEqual([['https://staging.example.com/#settings']])
  })
})
