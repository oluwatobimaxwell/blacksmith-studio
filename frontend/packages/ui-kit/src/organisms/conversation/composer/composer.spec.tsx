import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import { Composer } from './composer'

const KEY = 'composer-draft:conv-1'

function renderComposer(props: Partial<Parameters<typeof Composer>[0]> = {}) {
  return render(<Composer onSend={vi.fn()} placeholder="Message Adaeze…" persistDraftKey={KEY} {...props} />)
}

function typeDraft(text: string) {
  fireEvent.change(screen.getByPlaceholderText('Message Adaeze…'), {
    target: { value: text },
  })
}

describe('Composer draft persistence', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('should persist the draft while typing', () => {
    renderComposer()
    typeDraft('half a thought')

    expect(window.localStorage.getItem(KEY)).toBe(JSON.stringify('half a thought'))
  })

  it('should restore the draft on remount', () => {
    window.localStorage.setItem(KEY, JSON.stringify('came back to this'))
    renderComposer()

    expect(screen.getByPlaceholderText('Message Adaeze…')).toHaveValue('came back to this')
  })

  it('should clear the stored draft once sent', () => {
    const onSend = vi.fn()
    renderComposer({ onSend })
    typeDraft('ship it')

    fireEvent.keyDown(screen.getByPlaceholderText('Message Adaeze…'), {
      key: 'Enter',
    })

    expect(onSend).toHaveBeenCalled()
    expect(screen.getByPlaceholderText('Message Adaeze…')).toHaveValue('')
    expect(window.localStorage.getItem(KEY)).toBe(JSON.stringify(''))
  })

  it('should not write to storage without a key', () => {
    renderComposer({ persistDraftKey: null })
    typeDraft('ephemeral')

    expect(screen.getByPlaceholderText('Message Adaeze…')).toHaveValue('ephemeral')
    expect(window.localStorage.getItem(KEY)).toBeNull()
  })
})

describe('Composer with a draft the parent owns', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('should start from the value it is given and report each change', () => {
    const onChange = vi.fn()
    renderComposer({ value: 'Case 3 failed.', onChange })

    expect(screen.getByPlaceholderText('Message Adaeze…')).toHaveValue('Case 3 failed.')
    typeDraft('Case 3 failed. Also 4.')
    expect(onChange).toHaveBeenCalledWith('Case 3 failed. Also 4.')
    expect(window.localStorage.getItem(KEY)).toBeNull()
  })

  it('should send the value it was given', () => {
    const onSend = vi.fn()
    renderComposer({ value: 'Case 3 failed.', onChange: vi.fn(), onSend })

    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))

    expect(onSend).toHaveBeenCalledWith({ text: 'Case 3 failed.', attachments: [] })
  })
})

describe('Composer header', () => {
  it('should show a header inside the card, above the input', () => {
    renderComposer({ header: <p>Where you stand</p> })

    const header = screen.getByText('Where you stand')
    const input = screen.getByRole('textbox', { name: 'Message' })
    expect(header.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(header.closest('div')?.parentElement).toContainElement(input)
  })

  it('should render no header when none is given', () => {
    renderComposer()

    expect(screen.queryByText('Where you stand')).not.toBeInTheDocument()
  })
})

describe('Composer context and drops', () => {
  const PATH_TYPE = 'application/x-code-path'
  const dataTransfer = (types: string[], data: Record<string, string> = {}) => ({
    types,
    files: [],
    getData: (type: string) => data[type] ?? '',
  })

  beforeEach(() => {
    window.localStorage.clear()
  })

  it('should show the context chips above the box', () => {
    renderComposer({ context: <span>app.ts</span> })

    expect(screen.getByText('app.ts')).toBeInTheDocument()
  })

  it('should draw no chips row when the context is an empty list', () => {
    const { container } = renderComposer({ context: [] })

    expect(container.querySelector('.chakra-wrap')).toBeNull()
  })

  it('should send with no words when the context holds something', () => {
    const onSend = vi.fn()
    renderComposer({ onSend, context: <span>app.ts</span>, hasContext: true })

    fireEvent.keyDown(screen.getByPlaceholderText('Message Adaeze…'), { key: 'Enter' })

    expect(onSend).toHaveBeenCalledWith({ text: '', attachments: [] })
  })

  it('should say what dropping does while something it takes is dragged over it', () => {
    renderComposer({
      dropTarget: {
        accepts: (types) => types.includes(PATH_TYPE),
        onDrop: vi.fn(),
        label: 'Drop to add to your message',
      },
    })

    fireEvent.dragEnter(screen.getByPlaceholderText('Message Adaeze…'), { dataTransfer: dataTransfer([PATH_TYPE]) })

    expect(screen.getByText('Drop to add to your message')).toBeInTheDocument()
  })

  it('should say what dropping does while a drag the browser does not carry holds something over it', () => {
    renderComposer({
      dropTarget: { accepts: () => false, onDrop: vi.fn(), label: 'Drop to add to your message', isHeld: true },
    })

    expect(screen.getByText('Drop to add to your message')).toBeInTheDocument()
  })

  it('should hand a drop it takes to the drop target', () => {
    const onDrop = vi.fn()
    renderComposer({ dropTarget: { accepts: (types) => types.includes(PATH_TYPE), onDrop, label: 'Drop' } })
    const box = screen.getByPlaceholderText('Message Adaeze…')
    const carried = dataTransfer([PATH_TYPE], { [PATH_TYPE]: 'src/app.ts' })

    fireEvent.dragEnter(box, { dataTransfer: carried })
    fireEvent.drop(box, { dataTransfer: carried })

    expect(onDrop).toHaveBeenCalledTimes(1)
    expect(onDrop.mock.calls[0]?.[0].getData(PATH_TYPE)).toBe('src/app.ts')
  })

  it('should ignore a drag it does not take', () => {
    renderComposer({ dropTarget: { accepts: () => false, onDrop: vi.fn(), label: 'Drop to add to your message' } })

    fireEvent.dragEnter(screen.getByPlaceholderText('Message Adaeze…'), { dataTransfer: dataTransfer(['text/plain']) })

    expect(screen.queryByText('Drop to add to your message')).not.toBeInTheDocument()
  })
})

describe('Composer suggestion', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('should show the suggestion in place of the placeholder while the box is empty', () => {
    renderComposer({ suggestion: 'Add a test for the flag' })

    expect(screen.getByLabelText('Message')).toHaveAttribute('placeholder', 'Add a test for the flag')
  })

  it('should write the suggestion in on Tab', () => {
    renderComposer({ suggestion: 'Add a test for the flag' })

    fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Tab' })

    expect(screen.getByLabelText('Message')).toHaveValue('Add a test for the flag')
  })

  it('should leave Tab alone once something is written', () => {
    renderComposer({ suggestion: 'Add a test for the flag' })
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'my own words' } })

    fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Tab' })

    expect(screen.getByLabelText('Message')).toHaveValue('my own words')
    expect(screen.getByLabelText('Message')).toHaveAttribute('placeholder', 'Message Adaeze…')
  })
})
