import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { sessionTarget } from '@/api/hooks/chat'
import { TestCasesCard } from '../components/test-cases-card'
import { QaContext } from '../../qa/components/qa/qa-context'
import { checklist } from '@/shared/components/qa-checklist/__tests__/fixtures'
import { studioActions } from '@/stores'

describe('TestCasesCard', () => {
  it('should show how the test cases stand and open them in their tab', async () => {
    render(
      <QaContext.Provider
        value={{ ...checklist(), target: sessionTarget('p1', 's1'), latestRunId: null, qaName: 'Agent' }}
      >
        <TestCasesCard />
      </QaContext.Provider>,
    )

    expect(screen.getByText('Test cases')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /View/ }))
    expect(studioActions.get('s1').page).toBe('tests')
  })

  it('should show nothing, rather than break, in a chat drawn outside a studio', () => {
    render(<TestCasesCard />)

    expect(screen.queryByText('Test cases')).not.toBeInTheDocument()
  })
})
