import type { CSSProperties } from 'react'

/** The soft coloured wallpapers product pictures sit on, like a desktop behind an app's window. */
export enum Wallpaper {
  Ember = 'ember',
  Violet = 'violet',
  Ocean = 'ocean',
  Steel = 'steel',
  Moss = 'moss',
  Rose = 'rose',
}

interface WallpaperColors {
  light: string
  mid: string
  deep: string
  glow: string
}

/** Each wallpaper's four colours: the one place they are set, for the wallpaper itself and anything tinted to match. */
const WALLPAPER_COLORS: Record<Wallpaper, WallpaperColors> = {
  [Wallpaper.Ember]: { light: '#ffc79a', mid: '#e2683a', deep: '#5c1d0c', glow: '#ff9f68' },
  [Wallpaper.Violet]: { light: '#f3c4f7', mid: '#b45fd8', deep: '#3d1258', glow: '#e58ce8' },
  [Wallpaper.Ocean]: { light: '#b9d6ff', mid: '#4f7fd6', deep: '#0f2350', glow: '#8fb5ff' },
  [Wallpaper.Steel]: { light: '#dfe6ee', mid: '#7d8ea3', deep: '#1d2633', glow: '#b8c5d6' },
  [Wallpaper.Moss]: { light: '#d8f2c2', mid: '#5f9e5a', deep: '#11301a', glow: '#a8d98f' },
  [Wallpaper.Rose]: { light: '#ffd0d6', mid: '#d9667c', deep: '#4a1020', glow: '#ff9fb0' },
}

/** A wallpaper's colours, for art drawn outside the page, such as link previews. */
export function wallpaperColors(wallpaper: Wallpaper): WallpaperColors {
  return WALLPAPER_COLORS[wallpaper]
}

function wallpaperStyle({ light, mid, deep, glow }: WallpaperColors): CSSProperties {
  return {
    backgroundImage: [
      `radial-gradient(55% 70% at 18% 12%, ${light} 0%, transparent 70%)`,
      `radial-gradient(70% 90% at 92% 8%, ${glow} 0%, transparent 60%)`,
      `radial-gradient(80% 70% at 80% 100%, ${deep} 0%, transparent 70%)`,
      `linear-gradient(150deg, ${mid} 0%, ${deep} 100%)`,
    ].join(', '),
  }
}

/** Inline styles, because Chakra rewrites gradients in its background props. */
export const WALLPAPER_STYLE = Object.fromEntries(
  Object.entries(WALLPAPER_COLORS).map(([name, colors]) => [name, wallpaperStyle(colors)]),
) as Record<Wallpaper, CSSProperties>

/** Hex alpha for a page's glow: faint, so it lights the page without colouring the text. */
const GLOW_ALPHA = '30'

/** The light over the top of a page's entry: its wallpaper's colour when it has one, else a faint white. */
export function introGlowStyle(wallpaper?: Wallpaper): CSSProperties {
  const color = wallpaper ? `${WALLPAPER_COLORS[wallpaper].mid}${GLOW_ALPHA}` : 'rgba(255,255,255,0.07)'
  return { backgroundImage: `radial-gradient(45% 75% at 50% 0%, ${color} 0%, transparent 75%)` }
}

/** A fine dot grid that fades towards the edges, laid over a post's cover for texture. */
export const COVER_DOTS_STYLE: CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1.3px)',
  backgroundSize: '14px 14px',
  maskImage: 'radial-gradient(70% 70% at 50% 50%, #000 30%, transparent 80%)',
  WebkitMaskImage: 'radial-gradient(70% 70% at 50% 50%, #000 30%, transparent 80%)',
}

/** Darkens a hero's wallpaper toward its foot, so the words and controls on it read. */
export const HERO_SHADE =
  'linear-gradient(180deg, rgba(10,10,10,0.25) 0%, rgba(10,10,10,0.78) 70%, rgba(10,10,10,0.9) 100%)'

/** A faint light from a card's top left corner in a wallpaper's colour, so the card belongs to its page. */
export function cornerGlowStyle(wallpaper: Wallpaper): CSSProperties {
  return {
    backgroundImage: `radial-gradient(60% 120% at 0% 0%, ${WALLPAPER_COLORS[wallpaper].mid}${GLOW_ALPHA} 0%, transparent 70%)`,
  }
}
