import lockupDarkUrl from './svg/lockup-dark.svg'
import lockupLightUrl from './svg/lockup-light.svg'
import markDarkUrl from './svg/mark-dark.svg'
import markLightUrl from './svg/mark-light.svg'
import markMonoUrl from './svg/mark-mono.svg'
import markSolidUrl from './svg/mark-solid.svg'

export type BrandMarkVariant = 'light' | 'dark' | 'solid' | 'mono'
export type BrandLockupVariant = 'light' | 'dark'
export type BrandSize = 'sm' | 'md' | 'lg' | 'xl'

export const brandAssetUrls = {
  mark: {
    light: markLightUrl,
    dark: markDarkUrl,
    solid: markSolidUrl,
    mono: markMonoUrl,
  } as const satisfies Record<BrandMarkVariant, string>,
  lockup: {
    light: lockupLightUrl,
    dark: lockupDarkUrl,
  } as const satisfies Record<BrandLockupVariant, string>,
}

export const markSizeMap: Record<BrandSize, string> = {
  sm: '24px',
  md: '48px',
  lg: '96px',
  xl: '192px',
}

export const lockupSizeMap: Record<BrandSize, string> = {
  sm: '160px',
  md: '240px',
  lg: '360px',
  xl: '600px',
}
