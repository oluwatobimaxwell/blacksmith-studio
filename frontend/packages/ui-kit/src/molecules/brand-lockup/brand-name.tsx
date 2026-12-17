import { useBrand } from './brand-context'

/** The app's full product name as text, for copy that sits inside a
 *  sentence or heading: "Blacksmith Studio", or a product built on it. */
export function BrandName() {
  return <>{useBrand().name}</>
}
