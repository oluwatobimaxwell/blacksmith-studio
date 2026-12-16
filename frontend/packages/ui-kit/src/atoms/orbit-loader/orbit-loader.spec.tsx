import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { OrbitLoader } from './orbit-loader'

describe('OrbitLoader', () => {
  it('should say what is going on to a reader who cannot see it', () => {
    render(<OrbitLoader label="Reading files" />)

    expect(screen.getByRole('img', { name: 'Reading files' })).toBeInTheDocument()
  })
})
