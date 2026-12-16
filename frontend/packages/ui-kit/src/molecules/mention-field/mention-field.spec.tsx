import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { MentionField, type MentionFieldProps } from './mention-field'
import type { MentionTrigger } from './mention-types'

const ITEMS = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Writes the engine notes' },
  { value: 'alan', label: 'Alan Turing', description: 'Breaks codes' },
]
const AT: MentionTrigger = { text: '@', notAfter: /[A-Za-z0-9]/ }
const BRACE: MentionTrigger = { text: '{p.', closesWith: '}' }

function Harness(props: Partial<MentionFieldProps>) {
  const [value, setValue] = useState('')
  return (
    <MentionField
      label="Note"
      value={value}
      onChange={setValue}
      items={ITEMS}
      triggers={[AT, BRACE]}
      onInsert={(item) => `{p.${item.value}}`}
      searchPlaceholder="Search people"
      insertLabel="Insert a person"
      {...props}
    />
  )
}

describe('MentionField', () => {
  it('should open on a trigger with what follows as its search, and write the one picked where it began', async () => {
    const { user } = render(<Harness />)

    await user.type(screen.getByLabelText('Note'), 'Ask @')
    await user.type(await screen.findByRole('searchbox', { name: 'Search people' }), 'tur')
    await user.keyboard('{Enter}')

    expect(screen.getByLabelText('Note')).toHaveValue('Ask {p.alan}')
  })

  it('should search descriptions too, and pick with a click', async () => {
    const { user } = render(<Harness as="textarea" />)

    await user.click(screen.getByRole('button', { name: 'Insert a person' }))
    await user.type(await screen.findByRole('searchbox', { name: 'Search people' }), 'engine')
    await user.click(screen.getByRole('option', { name: /Ada Lovelace/ }))

    expect(screen.getByLabelText('Note')).toHaveValue('{p.ada}')
  })

  it('should leave a trigger inside a word alone', async () => {
    const { user } = render(<Harness />)

    await user.type(screen.getByLabelText('Note'), 'me@example.com')

    expect(screen.queryByRole('searchbox', { name: 'Search people' })).not.toBeInTheDocument()
  })

  it('should close with Escape and go back to the field, not opening again for that trigger', async () => {
    const { user } = render(<Harness />)

    await user.type(screen.getByLabelText('Note'), '@')
    await screen.findByRole('searchbox', { name: 'Search people' })
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('searchbox', { name: 'Search people' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Note')).toHaveValue('@')
  })
})
