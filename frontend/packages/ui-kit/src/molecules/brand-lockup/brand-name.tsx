import { useBrand } from './brand-context'

/** The app's full product name as text, for copy that sits inside a
 *  sentence or heading: "Blacksmith Experience", "Blacksmith Studio". */
export function BrandName() {
  return <>{useBrand().name}</>
}
