/**
 * Rendering a file from the repository.
 *
 * Two of these are load-bearing for safety rather than for looks. An
 * SVG and an HTML file are both markup, and both arrive from a
 * repository the product itself wrote into — so how they are put on
 * screen matters more than that they appear at all. Neither choice
 * shows up in the rendering if it regresses, which is why they are
 * asserted here.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { FilePreview } from '../components/file-preview'

describe('FilePreview', () => {
  it('should render an SVG as an image, never as markup in the page', () => {
    // Inlined, a repository SVG would run whatever script it carried
    // with the app's own origin behind it. Loaded through `<img>` a
    // browser refuses scripts and external references in it.
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>'
    const { container } = render(<FilePreview kind="svg" path="public/logo.svg" content={svg} />)

    const image = screen.getByAltText('public/logo.svg')

    expect(image.tagName).toBe('IMG')
    expect(image.getAttribute('src')).toMatch(/^data:image\/svg\+xml/)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('should frame an HTML file with no access to the app around it', () => {
    // `allow-scripts` without `allow-same-origin` is what forces an
    // opaque origin: the document cannot reach the session, storage
    // or the DOM outside its frame. Adding `allow-same-origin` here
    // would be equivalent to no sandbox at all.
    const { container } = render(<FilePreview kind="html" path="index.html" content="<h1>Hi</h1>" />)

    const frame = container.querySelector('iframe')

    expect(frame?.getAttribute('sandbox')).toBe('allow-scripts')
    expect(frame?.getAttribute('sandbox')).not.toContain('allow-same-origin')
    expect(frame?.getAttribute('srcdoc')).toBe('<h1>Hi</h1>')
  })

  it('should lay a delimited file out as the table it is', () => {
    render(<FilePreview kind="table" path="data/patients.csv" content={'name,address\nAda,"12 Bank St, Leeds"\n'} />)

    expect(screen.getByRole('columnheader', { name: 'name' })).toBeInTheDocument()
    // The address keeps its comma rather than becoming two cells.
    expect(screen.getByRole('cell', { name: '12 Bank St, Leeds' })).toBeInTheDocument()
  })

  it('should render markdown as it reads', () => {
    render(<FilePreview kind="markdown" path="README.md" content="# Clinic" />)

    expect(screen.getByRole('heading', { name: 'Clinic' })).toBeInTheDocument()
  })
})
