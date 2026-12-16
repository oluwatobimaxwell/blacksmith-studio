import { describe, expect, it } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import NotFoundPage from '../not-found-page'

describe('NotFoundPage', () => {
  it('should say the page does not exist and offer a way to the projects', async () => {
    const { user } = renderRoute(
      [
        { path: '/', element: <p>Projects</p> },
        { path: '*', element: <NotFoundPage /> },
      ],
      { initialEntries: ['/nowhere'] },
    )

    expect(screen.getByText("This page doesn't exist")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /go back/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Go to your projects' }))

    expect(await screen.findByText('Projects')).toBeInTheDocument()
  })
})
