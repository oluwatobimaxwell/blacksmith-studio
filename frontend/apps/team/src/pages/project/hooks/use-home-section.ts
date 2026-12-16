import { useStateParam } from '@/shared/hooks'
import { HOME_SECTION_PARAM, type HomeSection } from '../utils'

/** Which section of the project home is open, kept in the address so a link can open one. */
export function useHomeSection(): HomeSection {
  return useStateParam<HomeSection>(HOME_SECTION_PARAM, 'overview')[0]
}
