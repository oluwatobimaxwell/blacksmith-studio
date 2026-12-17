import { type ProductMarkProps } from '../../atoms/product-mark'
import { useBrand } from './brand-context'

/** The logo of whichever product this app is. */
export function BrandMark(props: ProductMarkProps) {
  const { mark: Mark } = useBrand()
  return <Mark {...props} />
}
