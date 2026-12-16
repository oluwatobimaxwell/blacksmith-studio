import { type LogoMarkProps } from '../../atoms/logo-mark'
import { useBrand } from './brand-context'

/** The logo of whichever product this app is. */
export function BrandMark(props: LogoMarkProps) {
  const { mark: Mark } = useBrand()
  return <Mark {...props} />
}
