import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { ImagePreview } from '../components/image-preview'
import { imageDataUrl } from '../utils'

describe('ImagePreview', () => {
  it('should draw the image the server sent', () => {
    render(<ImagePreview path="assets/logo.png" src={imageDataUrl('image/png', 'iVBORw0KGgo=')} />)

    expect(screen.getByRole('img', { name: 'assets/logo.png' })).toHaveAttribute(
      'src',
      'data:image/png;base64,iVBORw0KGgo=',
    )
  })

  it('should say its size once it loads, and switch between fitted and its own size', () => {
    render(<ImagePreview path="logo.png" src="data:image/png;base64,x" />)
    const image = screen.getByRole('img', { name: 'logo.png' })
    Object.defineProperty(image, 'naturalWidth', { value: 640 })
    Object.defineProperty(image, 'naturalHeight', { value: 480 })

    fireEvent.load(image)
    fireEvent.click(screen.getByRole('button', { name: 'Show the image at its own size' }))

    expect(screen.getByText('640 × 480 · actual size')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fit the image to the pane' })).toBeInTheDocument()
  })
})
