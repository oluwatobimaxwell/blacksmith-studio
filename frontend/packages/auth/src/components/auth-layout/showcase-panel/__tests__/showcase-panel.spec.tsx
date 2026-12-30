import { describe, expect, it, vi, afterEach } from 'vitest'
import { act, fireEvent, render, screen } from '@blacksmith/test-utils'
import { SHOWCASE_DWELL_MS } from '../hooks/use-showcase-rotation'
import { ShowcasePanel } from '../showcase-panel'
import type { ShowcaseSlide } from '../showcase-slide'

const slides: ShowcaseSlide[] = ['Plan', 'Discuss', 'Review'].map((name) => ({
  id: name.toLowerCase(),
  title: `${name} title`,
  body: `${name} body`,
  alt: `${name} window`,
  window: { light: `${name}.light.webp`, dark: `${name}.dark.webp` },
  detail: { light: `${name}-detail.light.webp`, dark: `${name}-detail.dark.webp`, pixelWidth: 800 },
}))

describe('ShowcasePanel', () => {
  afterEach(() => vi.useRealTimers())

  it('shows the first scene with its caption and moves on by itself', () => {
    vi.useFakeTimers()
    render(<ShowcasePanel slides={slides} />)
    expect(screen.getByAltText('Plan window')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Plan title' })).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(SHOWCASE_DWELL_MS))
    expect(screen.getByAltText('Discuss window')).toBeInTheDocument()
    expect(screen.queryByAltText('Plan window')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Discuss title' })).toBeInTheDocument()
  })

  it('holds the scene while the pointer is on the panel', () => {
    vi.useFakeTimers()
    render(<ShowcasePanel slides={slides} />)
    fireEvent.mouseEnter(screen.getByRole('region', { name: 'What Studio looks like' }))
    act(() => vi.advanceTimersByTime(SHOWCASE_DWELL_MS * 2))
    expect(screen.getByAltText('Plan window')).toBeInTheDocument()
  })

  it('moves between scenes by hand', () => {
    render(<ShowcasePanel slides={slides} />)
    fireEvent.click(screen.getByRole('button', { name: 'Previous screenshot' }))
    expect(screen.getByAltText('Review window')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next screenshot' }))
    expect(screen.getByAltText('Plan window')).toBeInTheDocument()
  })
})
