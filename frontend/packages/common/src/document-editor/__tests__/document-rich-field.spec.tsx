import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { DocumentRichField } from '../components/document-rich-field'

describe('DocumentRichField', () => {
  it('should show its markdown formatted in the document', async () => {
    render(<DocumentRichField label="Brief" value={'We take **card payments**'} onChange={() => undefined} />)

    expect(await screen.findByText('card payments')).toBeInTheDocument()
  })

  it('should open into a bigger editor named for the field', async () => {
    render(
      <DocumentRichField
        label="Brief"
        description="Why this sprint"
        value="We take card payments"
        onChange={() => undefined}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open Brief in a bigger editor' }))

    expect(await screen.findByRole('dialog')).toHaveTextContent('Why this sprint')
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
  })

  it('should show only a preview in place, and open the whole in the bigger editor on a click', async () => {
    render(
      <DocumentRichField
        label="Task 1 description"
        description="What to do"
        value={'Move the **tokens**'}
        onChange={() => undefined}
        isPreview
      />,
    )

    expect(await screen.findByText('tokens')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /in a bigger editor/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Open Task 1 description' }))

    expect(await screen.findByRole('dialog')).toHaveTextContent('What to do')
  })

  it('should offer its placeholder as the way in while there is nothing written', () => {
    render(
      <DocumentRichField
        label="Task 1 description"
        value=""
        placeholder="What to do, and what is true when it is done."
        onChange={() => undefined}
        isPreview
      />,
    )

    expect(screen.getByRole('button', { name: 'Open Task 1 description' })).toHaveTextContent(
      'What to do, and what is true when it is done.',
    )
  })
})
