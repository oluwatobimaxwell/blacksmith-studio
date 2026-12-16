import { Box, Grid, type GridProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'

export interface AppShellProps extends Omit<GridProps, 'children'> {
  rail?: ReactNode
  children: ReactNode
  railWidth?: string | number
  contentMaxW?: string | number
  contentPadding?: string | number
  /** Optional full-width strip rendered at the very top of the main
   *  area, above the max-width content wrapper. Use for app-wide
   *  notices like "reconnect your account" — sits flush above the
   *  page content on every route inside the layout. */
  topBar?: ReactNode
}

export function AppShell({
  rail,
  children,
  railWidth = '248px',
  contentMaxW = '1200px',
  contentPadding = '40px',
  topBar,
  ...rest
}: AppShellProps) {
  return (
    <Grid
      templateColumns={rail ? `${railWidth} 1fr` : '1fr'}
      minH="screen"
      position="relative"
      transition="grid-template-columns 0.18s cubic-bezier(0.16, 1, 0.3, 1)"
      {...rest}
    >
      {rail}
      <Box as="main" position="relative" overflowX="hidden" minW={0}>
        {topBar}
        <Box maxW={contentMaxW} mx="auto" px={contentPadding} py={contentPadding}>
          {children}
        </Box>
      </Box>
    </Grid>
  )
}
