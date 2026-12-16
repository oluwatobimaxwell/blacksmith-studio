import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** The release notes the Django chat links to, as their page shows when shared. */
const RELEASE_NOTES = {
  url: 'https://docs.djangoproject.com/en/5.1/releases/5.1/',
  title: 'Django 5.1 release notes',
  description:
    'Welcome to Django 5.1! These release notes cover the new features, as well as some backwards incompatible changes you should be aware of when upgrading.',
  image: '/apple-touch-icon.png',
  site_name: 'Django documentation',
}

/** A preview for the release notes; none for any other link. */
export const ledgerLinkHandlers = [
  http.get(api('/api/search/link/'), ({ request }) => {
    const url = new URL(request.url).searchParams.get('url')
    return HttpResponse.json({ preview: url === RELEASE_NOTES.url ? RELEASE_NOTES : null })
  }),
]
