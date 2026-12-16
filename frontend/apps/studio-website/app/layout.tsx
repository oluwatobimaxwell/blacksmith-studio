import type { Metadata, Viewport } from 'next'
import { ColorModeScript } from '@chakra-ui/react'
import '@blacksmith/ui-kit/fonts.css'
import { geist, geistMono } from './fonts'
import { Providers } from './providers'
import { SiteShell } from '@/components/shell'
import { COLOR_MODE_STORAGE_KEY, INITIAL_COLOR_MODE } from '@/lib/color-mode'
import { CANVAS_COLOR } from '@/lib/layout'
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from '@/lib/site-meta'

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: ${SITE_TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_US',
    url: '/',
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', title: `${SITE_NAME}: ${SITE_TAGLINE}`, description: SITE_DESCRIPTION },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
    shortcut: '/favicon.ico',
  },
}

export const viewport: Viewport = { themeColor: CANVAS_COLOR }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable}`}
      data-theme="dark"
      style={{ colorScheme: 'dark' }}
      suppressHydrationWarning
    >
      <body className="chakra-ui-dark" suppressHydrationWarning>
        <ColorModeScript initialColorMode={INITIAL_COLOR_MODE} storageKey={COLOR_MODE_STORAGE_KEY} />
        <Providers>
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  )
}
