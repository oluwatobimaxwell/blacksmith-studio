import { Box } from '@chakra-ui/react'
import { useSearchParams } from 'react-router-dom'
import { Puzzle } from 'lucide-react'
import { AppCrashed } from '@/features/studio/apps/components/app-crashed'
import { AppErrorNote } from '@/features/studio/apps/components/app-error-note'
import { AppFrameSkeleton } from '@/features/studio/apps/components/app-frame-skeleton'

const APP = { name: 'Dispute Desk', logoUrl: '', icon: <Puzzle /> }

const CRASH = {
  message: "Cannot read properties of undefined (reading 'map')",
  stack: [
    "TypeError: Cannot read properties of undefined (reading 'map')",
    '    at DisputeList (ui/screens/disputes.tsx:42:28)',
    '    at renderWithHooks (react-dom.development.js:15486:18)',
    '    at mountIndeterminateComponent (react-dom.development.js:20103:13)',
  ].join('\n'),
  isShown: false,
}

/** An app's tab as its developer sees it, for checking their design: while its screen opens (no state), once an
 *  error took it down (`?state=crash`), or with the note they get when the app shows its own error page
 *  (`?state=note`). */
export function AppScreenStatesRoute() {
  const [params] = useSearchParams()
  return (
    <Box h="100vh" bg="surface.canvas">
      {params.get('state') === 'crash' && (
        <AppCrashed crash={CRASH} app={APP} onReload={() => undefined} onAskFix={() => undefined} />
      )}
      {params.get('state') === 'note' && (
        <Box position="relative" h="full">
          <AppErrorNote app={APP} error={CRASH} onAskFix={() => undefined} onDismiss={() => undefined} />
        </Box>
      )}
      {!params.get('state') && <AppFrameSkeleton app={APP} />}
    </Box>
  )
}
