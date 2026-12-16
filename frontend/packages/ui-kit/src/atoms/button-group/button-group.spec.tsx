import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '../button'
import { ButtonGroup } from './button-group'

describe('ButtonGroup', () => {
  it('should render its buttons as a group', () => {
    render(
      <ButtonGroup isAttached>
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>,
    )

    expect(screen.getByRole('group')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'One' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Two' })).toBeInTheDocument()
  })
})
