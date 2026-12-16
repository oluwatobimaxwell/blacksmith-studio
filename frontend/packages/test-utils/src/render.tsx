import { useState, type ReactElement, type ReactNode } from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ChakraProvider } from '@chakra-ui/react'
import { theme } from '@blacksmith/ui-kit/theme'
import { MemoryRouter, RouterProvider, createMemoryRouter, type RouteObject } from 'react-router-dom'

/**
 * Stable QueryClient per provider mount — recreating one on every render
 * resets in-flight queries during route transitions and produces flaky
 * tests.
 */
function CustomQueryClientProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, gcTime: 0 },
          mutations: { retry: false },
        },
      }),
  )
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

function BaseProviders({ children }: { children: ReactNode }) {
  return (
    <ChakraProvider theme={theme}>
      <CustomQueryClientProvider>{children}</CustomQueryClientProvider>
    </ChakraProvider>
  )
}

interface TestProvidersProps {
  children: ReactNode
  routerEntries?: string[]
}

function TestProviders({ children, routerEntries = ['/'] }: TestProvidersProps) {
  return (
    <BaseProviders>
      <MemoryRouter initialEntries={routerEntries}>{children}</MemoryRouter>
    </BaseProviders>
  )
}

export interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  /** Initial routes for the in-memory router. Defaults to `['/']`. */
  routerEntries?: string[]
}

/**
 * Render a component wrapped in the standard app providers:
 *   - ChakraProvider (kit theme)
 *   - stable QueryClient
 *   - MemoryRouter
 *
 * `@blacksmith/auth.useAuth` is globally mocked in `setup.ts` to return
 * a logged-in "Test User", so pages that read the current user work
 * without any per-test wiring.
 *
 * Returns the testing-library render result plus a fresh
 * `@testing-library/user-event` instance.
 */
function customRender(ui: ReactElement, { routerEntries, ...rest }: CustomRenderOptions = {}) {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders routerEntries={routerEntries}>{children}</TestProviders>
  )
  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: Wrapper, ...rest }),
  }
}

export type MemoryRouterOpts = Parameters<typeof createMemoryRouter>[1]

/**
 * Render a route tree wrapped in the standard app providers, using
 * `createMemoryRouter` + `RouterProvider`. Use this when a page
 * navigates and you need to assert the destination route renders.
 */
function renderRoute(
  routes: RouteObject[],
  routerOpts?: MemoryRouterOpts,
  options: Omit<RenderOptions, 'wrapper'> = {},
) {
  const Wrapper = ({ children }: { children: ReactNode }) => <BaseProviders>{children}</BaseProviders>
  const router = createMemoryRouter(routes, routerOpts)
  return {
    user: userEvent.setup(),
    // Exposed so a test can navigate the way the app does rather than
    // re-rendering — the only way to reach a route change that keeps
    // the component mounted, which is where one-shot state goes wrong.
    router,
    ...render(<RouterProvider router={router} />, {
      wrapper: Wrapper,
      ...options,
    }),
  }
}

export {
  customRender as render,
  renderRoute,
  CustomQueryClientProvider as QueryClientProvider,
  BaseProviders,
  TestProviders,
}

export * from '@testing-library/react'
