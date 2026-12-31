import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { ChakraProvider } from '@chakra-ui/react'
import { BrandProvider, StudioMark } from '@blacksmith/ui-kit'
import { ConversationLinksProvider } from '@blacksmith/common'
import { WorkspaceAppProvider } from '@blacksmith/common/workspace-app'
import { ARTIFACT_WORDS, DocWordsProvider } from '@blacksmith/common/docs-screen'
import { RealtimeProvider as RealtimeV2Provider } from '@blacksmith/common/realtime'
import { AuthProvider } from '@blacksmith/auth'
import theme from '@/theme'
import { RealtimeProvider } from '@/realtime'
import { routes } from '@/router/routes'
import { conversationLinks } from '@/shared/conversation-links'
import { WORKSPACE_APP } from '@/shared/utils/workspace-app'
import { BRAND_PRODUCT } from '@/shared/brand'
import { fakeAuthAdapter } from './fake-auth-adapter'
import { signedOutAuthAdapter } from './signed-out-auth-adapter'
import { forcedColorMode, type ColorMode as ProbeMode } from '@ui-kit/theme'
import { ledgerViewer, type PersonKey } from './ledger/people'
import { PROBE_ROUTES } from './probe-routes'

/** The app as it runs, signed in as one of Ledger's team, on one page, in one colour mode, against Ledger's data. */
export function ProbeApp({
  path,
  mode,
  viewer,
  isSignedOut,
}: {
  path: string
  mode: ProbeMode
  viewer: PersonKey
  isSignedOut: boolean
}) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } }),
  )
  const [router] = useState(() => createMemoryRouter([...PROBE_ROUTES, ...routes], { initialEntries: [path] }))
  const [adapter] = useState(() => (isSignedOut ? signedOutAuthAdapter() : fakeAuthAdapter(ledgerViewer(viewer))))
  return (
    <ChakraProvider theme={theme} colorModeManager={forcedColorMode(mode)}>
      <BrandProvider product={BRAND_PRODUCT} mark={StudioMark}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider adapter={adapter}>
            <RealtimeProvider>
              <RealtimeV2Provider>
                <WorkspaceAppProvider app={WORKSPACE_APP}>
                  <DocWordsProvider words={ARTIFACT_WORDS}>
                    <ConversationLinksProvider links={conversationLinks}>
                      <RouterProvider router={router} />
                    </ConversationLinksProvider>
                  </DocWordsProvider>
                </WorkspaceAppProvider>
              </RealtimeV2Provider>
            </RealtimeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </BrandProvider>
    </ChakraProvider>
  )
}
