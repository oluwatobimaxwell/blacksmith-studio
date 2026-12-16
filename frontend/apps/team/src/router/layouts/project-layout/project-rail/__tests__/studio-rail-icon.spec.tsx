import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { StudioRailIcon } from '../studio-rail-icon'

describe('StudioRailIcon', () => {
  it('should show the agent ringed as in the conversation while any chat works, saying how many', () => {
    render(<StudioRailIcon standing={{ tone: 'working', text: '2 chats working' }} />)

    expect(screen.getByRole('img', { name: '2 chats working' })).toBeInTheDocument()
  })

  it('should show the agent alone when no chat is working', () => {
    render(<StudioRailIcon standing={{ tone: 'idle', text: '' }} />)

    expect(screen.getByRole('img', { name: 'Agent' })).toBeInTheDocument()
  })
})
