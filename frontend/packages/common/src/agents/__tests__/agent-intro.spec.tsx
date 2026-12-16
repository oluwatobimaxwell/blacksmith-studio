import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { AgentIntro } from '../agent-intro'

describe('AgentIntro', () => {
  it('should introduce a teammate by their team, name, role and pronouns', () => {
    render(
      <AgentIntro
        name="Maya"
        role="Tech lead"
        teamLabel="Leadership"
        pronouns="she/her"
        starters={[]}
        onStart={() => undefined}
      />,
    )

    expect(screen.getByText('Leadership')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Maya' })).toBeInTheDocument()
    expect(screen.getByText('Tech lead')).toBeInTheDocument()
    expect(screen.getByText('she/her')).toBeInTheDocument()
  })

  it('should introduce them by name alone when given no team, role or pronouns', () => {
    render(<AgentIntro name="Maya" role="" starters={[]} onStart={() => undefined} />)

    expect(screen.getByRole('heading', { name: 'Maya' })).toBeInTheDocument()
    expect(screen.queryByText('·')).not.toBeInTheDocument()
  })
})
