/**
 * What we write into the repository, as the two halves' options.
 *
 * The shape is not asked for. It is derived: a backend and a frontend
 * add up to one of the shapes on offer, and the pair that adds up to
 * none of them is the answer that writes nothing. Everything worth
 * pinning here is that arithmetic, and the part of it that stops a
 * reader reaching a shape nobody offered.
 */
import { describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@blacksmith/test-utils'
import type { ProjectShape } from '@blacksmith/api'
import { SCAFFOLD_STACKS } from '@/__tests__/mocks/handlers'
import { StackPicker, useStackChoice, type StackAnswer } from '..'

const SHAPES = SCAFFOLD_STACKS.project_types as ProjectShape[]
const shape = (value: string) => SHAPES.find((row) => row.value === value) as ProjectShape

/** The picker and, beside it, the answer it is currently giving, so a
 *  test can read the derived shape without reaching into the hook. */
function Harness({
  offered,
  allowNothing = false,
  restore = null,
}: {
  offered: ProjectShape[]
  allowNothing?: boolean
  restore?: StackAnswer | null
}) {
  const choice = useStackChoice({ offered, allowNothing, restore })

  return (
    <>
      <StackPicker choice={choice} />
      <output data-testid="answer">
        {choice.projectType || 'none'}/{choice.backendFramework || 'none'}
      </output>
      <output data-testid="frontend">{choice.frontendFramework || 'none'}</output>
    </>
  )
}

const answer = () => screen.getByTestId('answer').textContent

/** One half's options: every one of them is on screen, no menu to open. */
function half(name: 'Backend' | 'Frontend') {
  return within(screen.getByRole('radiogroup', { name }))
}

async function choose(user: ReturnType<typeof render>['user'], name: 'Backend' | 'Frontend', option: RegExp) {
  await user.click(half(name).getByRole('radio', { name: option }))
}

describe('StackPicker', () => {
  it('should open on what the offer assumes', async () => {
    render(<Harness offered={SHAPES} />)

    await waitFor(() => expect(answer()).toBe('fullstack/django'))
  })

  it('should derive the shape from the two halves', async () => {
    const { user } = render(<Harness offered={SHAPES} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    await choose(user, 'Frontend', /no frontend/i)

    // Nobody said "backend only". They said "no frontend", which is
    // the same thing said in the terms the CLI is given.
    expect(answer()).toBe('backend/django')
  })

  it('should keep the framework and the shape as one answer', async () => {
    const { user } = render(<Harness offered={SHAPES} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    await choose(user, 'Backend', /express/i)

    expect(answer()).toBe('fullstack/express')
  })

  it('should not name a backend for a shape that has none', async () => {
    const { user } = render(<Harness offered={SHAPES} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    await choose(user, 'Backend', /no backend/i)

    expect(answer()).toBe('frontend/none')
  })

  it('should offer no way out of a shape the offer does not have', async () => {
    // A road map whose sprints need both halves names one shape, and
    // then neither half can be dropped: a row that undoes itself is
    // worse than a row that is not there.
    render(<Harness offered={[shape('fullstack')]} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    expect(half('Frontend').queryByRole('radio', { name: /no frontend/i })).not.toBeInTheDocument()
  })

  it('should still offer every backend on a road map that fixes the shape', async () => {
    // A brief says what to build rather than which library to reach
    // for, so the same sprints survive either backend.
    const { user } = render(<Harness offered={[shape('fullstack')]} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    await choose(user, 'Backend', /express/i)

    expect(answer()).toBe('fullstack/express')
  })

  it('should move the other half rather than go dead', async () => {
    // Only `backend` and `frontend` are on offer, so setting both
    // halves cannot stand. Refusing the press would be a control
    // somebody presses twice and then reports as broken.
    const { user } = render(<Harness offered={[shape('frontend'), shape('backend')]} />)
    await waitFor(() => expect(answer()).toBe('frontend/none'))

    await choose(user, 'Backend', /django/i)

    expect(answer()).toBe('backend/django')
  })

  it('should let the empty-repo route answer with nothing at all', async () => {
    const { user } = render(<Harness offered={SHAPES} allowNothing />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    await choose(user, 'Frontend', /no frontend/i)
    await choose(user, 'Backend', /no backend/i)

    expect(answer()).toBe('none/none')
    expect(screen.getByText(/start it yourself/i)).toBeInTheDocument()
  })

  it('should refuse that answer where something has to be written', async () => {
    const { user } = render(<Harness offered={SHAPES} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    await choose(user, 'Frontend', /no frontend/i)

    expect(half('Backend').queryByRole('radio', { name: /no backend/i })).not.toBeInTheDocument()
  })

  it('should say what the two controls add up to', async () => {
    // The point of the arrangement: nobody should have to work out
    // that a backend and a frontend is what we call fullstack.
    render(<Harness offered={SHAPES} />)

    expect(await screen.findByText('Backend and frontend')).toBeInTheDocument()
    expect(screen.getByText('Django · DRF · React · Vite')).toBeInTheDocument()
  })

  it('should open a row to say what it is, without choosing it', async () => {
    const { user } = render(<Harness offered={SHAPES} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))
    expect(screen.queryByText('TypeScript.')).not.toBeInTheDocument()

    await user.click(half('Backend').getByRole('button', { name: 'About Express' }))

    expect(screen.getByText('TypeScript.')).toBeInTheDocument()
    expect(answer()).toBe('fullstack/django')
  })

  it('should take Vue for the frontend and keep the shape', async () => {
    const { user } = render(<Harness offered={SHAPES} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))
    expect(screen.getByTestId('frontend')).toHaveTextContent('react')

    await choose(user, 'Frontend', /vue 3/i)

    expect(answer()).toBe('fullstack/django')
    expect(screen.getByTestId('frontend')).toHaveTextContent('vue')
  })

  it('should draw a mark beside each framework', async () => {
    render(<Harness offered={SHAPES} />)
    await waitFor(() => expect(answer()).toBe('fullstack/django'))

    expect(await screen.findByLabelText('express')).toBeInTheDocument()
    expect(screen.getAllByLabelText('django').length).toBeGreaterThan(0)
  })

  it('should open on an answer already given', async () => {
    // Pressing Back, or resuming a draft tomorrow, has to find the
    // pair they chose rather than the one we would have suggested.
    render(
      <Harness
        offered={SHAPES}
        allowNothing
        restore={{ projectType: 'backend', backendFramework: 'express', frontendFramework: '' }}
      />,
    )

    await waitFor(() => expect(answer()).toBe('backend/express'))
    expect(screen.getByText('Backend only')).toBeInTheDocument()
  })

  it('should open on the frontend already chosen', async () => {
    render(
      <Harness
        offered={SHAPES}
        restore={{ projectType: 'fullstack', backendFramework: 'django', frontendFramework: 'vue' }}
      />,
    )

    await waitFor(() => expect(screen.getByTestId('frontend').textContent).toBe('vue'))
  })

  it('should treat a restored "nothing" as the answer it is', async () => {
    // "Write nothing" and "not asked yet" are both two empty strings.
    // Restoring the first has to stay nothing rather than fall back
    // to what the screen would otherwise suggest.
    render(
      <Harness
        offered={SHAPES}
        allowNothing
        restore={{ projectType: '', backendFramework: '', frontendFramework: '' }}
      />,
    )

    // The controls first: 'none/none' is also what the picker reads
    // as before the lists arrive, so asserting it straight away would
    // pass against a pair of skeletons.
    await screen.findByLabelText('Backend')

    expect(answer()).toBe('none/none')
    expect(screen.getByText(/start it yourself/i)).toBeInTheDocument()
  })
})
