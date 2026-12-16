import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { type Wallpaper, wallpaperColors } from './backdrops'
import { CANVAS_COLOR } from './layout'
import { SITE_NAME, SITE_URL } from './site-meta'

/** The size chat apps and social sites show a link's preview at. */
export const OG_SIZE = { width: 1200, height: 630 }
export const OG_CONTENT_TYPE = 'image/png'

interface OgImage {
  /** A word or two over the title: the part of the site it is from. */
  eyebrow: string
  title: string
  wallpaper: Wallpaper
}

const read = (path: string) => readFile(join(process.cwd(), path))

/** A page's link preview: the brand, what part of the site it is, and its title, lit in its wallpaper's colours. */
export async function ogImage({ eyebrow, title, wallpaper }: OgImage) {
  const [regular, medium, mark] = await Promise.all([
    read('assets/fonts/geist-400.ttf'),
    read('assets/fonts/geist-500.ttf'),
    read('public/favicon.png'),
  ])
  const colors = wallpaperColors(wallpaper)
  const markSrc = `data:image/png;base64,${mark.toString('base64')}`
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        padding: '64px 72px',
        background: CANVAS_COLOR,
        color: 'white',
        fontFamily: 'Geist',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -260,
          right: -220,
          width: 820,
          height: 820,
          display: 'flex',
          borderRadius: 9999,
          backgroundImage: `radial-gradient(circle, ${colors.glow} 0%, ${colors.mid} 30%, transparent 70%)`,
          opacity: 0.55,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -340,
          right: 120,
          width: 760,
          height: 760,
          display: 'flex',
          borderRadius: 9999,
          backgroundImage: `radial-gradient(circle, ${colors.deep} 0%, transparent 70%)`,
          opacity: 0.9,
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <img src={markSrc} width={44} height={44} style={{ borderRadius: 10 }} />
        <div style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em' }}>{SITE_NAME}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div
          style={{
            fontSize: 22,
            fontWeight: 500,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: colors.light,
          }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            fontSize: title.length > 48 ? 60 : 72,
            fontWeight: 500,
            letterSpacing: '-0.025em',
            lineHeight: 1.08,
            maxWidth: 980,
          }}
        >
          {title}
        </div>
      </div>
      <div style={{ display: 'flex', fontSize: 22, color: 'rgba(255,255,255,0.55)' }}>{new URL(SITE_URL).host}</div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Geist', data: regular, weight: 400, style: 'normal' },
        { name: 'Geist', data: medium, weight: 500, style: 'normal' },
      ],
    },
  )
}
