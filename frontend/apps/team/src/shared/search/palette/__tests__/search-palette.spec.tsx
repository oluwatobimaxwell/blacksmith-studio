/**
 * The palette end to end.
 *
 * Four things are worth holding. The shortcut has to open it from
 * anywhere; one flat cursor has to cross the family headings; the
 * fence has to be stated and never offered as a choice, because
 * search reaches the open project and nothing else; and the full view
 * has to be offered only where something is mounted to open it.
 */
import { describe, expect, it } from 'vitest'
import { useSearchParams } from 'react-router-dom'
import { renderRoute, screen, waitFor, within } from '@blacksmith/test-utils'
import { Path } from '@/router/paths'
import { SearchLayer } from '../../search-layer'

/** Echoes the intent a `new` command hands the destination. */
function ComposeProbe() {
  const [params] = useSearchParams()
  return <div>compose:{params.get('compose') ?? 'none'}</div>
}

/**
 * `SearchLayer` sits over the project routes and nothing else, as it
 * does in the app — the workspace route below is deliberately outside
 * it, so "no palette out here" is a thing this file can test rather
 * than a thing the route file merely asserts.
 */
function renderPalette(initialEntry = '/w-1/projects/p-1') {
  return renderRoute(
    [
      { path: Path.Overview, element: <div>Workspace</div> },
      {
        element: <SearchLayer />,
        children: [
          { path: Path.Project, element: <div>Project home</div> },
          { path: Path.ProjectDocs, element: <ComposeProbe /> },
          { path: '*', element: <div>Elsewhere</div> },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  )
}

async function openPalette(user: ReturnType<typeof renderPalette>['user']) {
  await user.keyboard('{Control>}k{/Control}')
  return screen.findByRole('textbox', { name: 'Search everything' })
}

describe('SearchPalette', () => {
  it('should stay closed until the shortcut is pressed', () => {
    renderPalette()

    expect(screen.queryByRole('textbox', { name: 'Search everything' })).not.toBeInTheDocument()
  })

  it('should open on the command shortcut inside a project', async () => {
    const { user } = renderPalette()

    expect(await openPalette(user)).toBeInTheDocument()
  })

  it('should not exist outside a project', async () => {
    const { user } = renderPalette('/w-1')

    // Search reaches the open project and nothing else, so where there
    // is no project there is nothing for the shortcut to open — and no
    // affordance offering it either.
    await user.keyboard('{Control>}k{/Control}')

    expect(screen.queryByRole('textbox', { name: 'Search everything' })).not.toBeInTheDocument()
  })

  it('should offer the verbs and operators on a first run', async () => {
    const { user } = renderPalette()
    await openPalette(user)

    expect(await screen.findByText('Search tips')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'goto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'new' })).toBeInTheDocument()
    // One card, not a stack of labelled sections — the launcher's job
    // is to get out of the way.
    expect(screen.queryByText('Searches across')).not.toBeInTheDocument()
    expect(screen.queryByText('Narrow it down')).not.toBeInTheDocument()
    expect(screen.queryByText('Recent searches')).not.toBeInTheDocument()
  })

  it('should keep waiting for words when only a filter is set', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'in:docs ')

    // The filter is armed and visible, but nothing has been searched
    // for — reporting "nothing found" here would be a lie about a
    // query that never ran.
    expect(await screen.findByRole('button', { name: 'Remove filter: Docs' })).toBeInTheDocument()
    expect(screen.queryByText(/^Nothing in /)).not.toBeInTheDocument()
  })

  it('should let a tip fill the field', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    // A verb and not an operator: `in:docs` would be lifted straight
    // back out of the field and rendered as a chip, so the field it
    // filled would read empty.
    await user.click(screen.getByRole('button', { name: 'goto' }))

    expect(field).toHaveValue('goto ')
  })

  it('should group results by family', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'auth')

    const listbox = await screen.findByRole('listbox', {
      name: 'Search results',
    })
    expect(within(listbox).getByText('Work')).toBeInTheDocument()
    expect(within(listbox).getByText('Docs & notes')).toBeInTheDocument()
  })

  it('should lift a typed operator into a removable chip', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'auth in:docs ')

    const chip = await screen.findByRole('button', {
      name: 'Remove filter: Docs',
    })
    expect(field).toHaveValue('auth ')

    await user.click(chip)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove filter: Docs' })).not.toBeInTheDocument())
    // The space the reader typed survives the removal — taking it back
    // would move the caret they left there.
    expect(field).toHaveValue('auth ')
  })

  it('should move one cursor across the family headings', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)
    await user.type(field, 'auth')
    const listbox = await screen.findByRole('listbox', {
      name: 'Search results',
    })

    const rows = () => within(listbox).getAllByRole('option')
    expect(rows()[0]).toHaveAttribute('aria-selected', 'true')

    // Far enough to leave the first family behind — the cursor must
    // step over the heading rather than stopping at it.
    const stepsToNextFamily = rows().length
    for (let step = 0; step < stepsToNextFamily - 1; step += 1) {
      await user.keyboard('{ArrowDown}')
    }

    const selected = rows().filter((row) => row.getAttribute('aria-selected') === 'true')
    expect(selected).toHaveLength(1)
    expect(rows()[rows().length - 1]).toHaveAttribute('aria-selected', 'true')
  })

  it('should open the highlighted result on enter', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)
    await user.type(field, 'auth')
    await screen.findByRole('listbox', { name: 'Search results' })

    await user.keyboard('{Enter}')

    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Search everything' })).not.toBeInTheDocument())
  })

  it('should name the project it searches instead of offering a scope', async () => {
    const { user } = renderPalette()
    await openPalette(user)

    // The fence is the placeholder, not a picker — a control here
    // would have had one real option.
    expect(screen.queryByRole('button', { name: /workspace/i })).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Search everything' })).toHaveAttribute(
      'placeholder',
      expect.stringContaining('Search'),
    )
  })

  it('should say which project came up empty', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'nothingmatchesthis')

    // "Nothing" always means "nothing in this project" — naming it is
    // what stops the reader concluding the thing does not exist.
    expect(await screen.findByText(/^Nothing in /)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /elsewhere/ })).not.toBeInTheDocument()
  })

  it('should preview whichever result the cursor is on', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)
    await user.type(field, 'access token')

    const listbox = await screen.findByRole('listbox', {
      name: 'Search results',
    })
    const first = within(listbox).getAllByRole('option')[0]!
    const title = 'Refresh the access token before it expires'
    // The row splits its title around the matched terms, so the string
    // lives across several elements rather than in one of them.
    expect(first).toHaveTextContent(title)

    // The preview column is a large-screen affordance, so jsdom reads
    // it as hidden — assert on the label rather than the role.
    const preview = screen.getByLabelText('Result preview')
    expect(within(preview).getByText(title)).toBeInTheDocument()
  })

  it('should tell the reader when a result matched on meaning alone', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'auth')
    await screen.findByRole('listbox', { name: 'Search results' })

    expect(screen.getAllByLabelText(/Matched on meaning/).length).toBeGreaterThan(0)
  })

  it('should answer a verb with places rather than a search', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'goto')

    const listbox = await screen.findByRole('listbox', {
      name: 'Search results',
    })
    expect(within(listbox).getByText('Sprints')).toBeInTheDocument()
    // The verb took the whole input, so nothing was looked up — the
    // family headings a search would have drawn are absent.
    expect(within(listbox).queryByText('Work')).not.toBeInTheDocument()
    expect(within(listbox).queryByText('Knowledge')).not.toBeInTheDocument()
  })

  it('should open the place a command names', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'goto artifacts')
    await screen.findByRole('listbox', { name: 'Search results' })
    await user.keyboard('{Enter}')

    expect(await screen.findByText('compose:none')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Search everything' })).not.toBeInTheDocument())
  })

  it('should ask the destination to open its composer', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'new artifact')
    await screen.findByRole('listbox', { name: 'Search results' })
    await user.keyboard('{Enter}')

    expect(await screen.findByText('compose:doc')).toBeInTheDocument()
  })

  it('should carry its open state in the URL', async () => {
    const { user, router } = renderPalette()

    await openPalette(user)

    expect(router.state.location.search).toContain('searchPalette=1')
  })

  it('should write what is typed into the URL', async () => {
    const { user, router } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'token refresh')

    // On the debounce the request already waits for, not per keystroke
    // — every param write is a router navigation.
    await waitFor(() => expect(router.state.location.search).toContain('search=token+refresh'))
  })

  it('should open from a link, seeded', async () => {
    renderPalette('/w-1/projects/p-1?searchPalette=1&search=token+refresh')

    // No shortcut pressed — the URL is the state, so arriving at one
    // that names the palette is the same as opening it.
    expect(await screen.findByRole('textbox', { name: 'Search everything' })).toHaveValue('token refresh')
  })

  it('should take its key out of the URL when it closes', async () => {
    const { user, router } = renderPalette()
    await openPalette(user)

    await user.keyboard('{Escape}')

    await waitFor(() => expect(router.state.location.search).not.toContain('searchPalette'))
  })

  it('should offer a command above the results it shares a word with', async () => {
    const { user } = renderPalette()
    const field = await openPalette(user)

    await user.type(field, 'artifacts')

    const listbox = await screen.findByRole('listbox', {
      name: 'Search results',
    })
    const options = within(listbox).getAllByRole('option')
    expect(options[0]).toHaveTextContent('Artifacts')
    expect(options[0]).toHaveTextContent('Go to')
  })
})
