import type { Metadata } from 'next'
import { SITE_NAME } from './site-meta'

interface PageMetadata {
  title: string
  description: string
  /** The page's address on the site, for its canonical link and its preview. */
  path: string
  /** For a blog post: when it was published. */
  publishedTime?: string
  /** Kept out of search, for a page the site does not link to. */
  unlisted?: boolean
}

/** A page's title and description, said again for link previews in chats and on social sites. Its preview image is
 *  the opengraph-image beside the page. */
export function pageMetadata({ title, description, path, publishedTime, unlisted }: PageMetadata): Metadata {
  const previewTitle = `${title} · ${SITE_NAME}`
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(unlisted ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: publishedTime ? 'article' : 'website',
      ...(publishedTime ? { publishedTime } : {}),
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      title: previewTitle,
      description,
    },
    twitter: { card: 'summary_large_image', title: previewTitle, description },
  }
}
