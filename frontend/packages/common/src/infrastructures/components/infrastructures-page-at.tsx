import { Suspense } from 'react'
import { Center } from '@chakra-ui/react'
import { Spinner } from '@blacksmith/ui-kit'
import { useInfrastructuresPageAt } from '../hooks/use-infrastructures-page-at'
import { InfrastructuresIndex } from '../utils/infrastructure-pages'
import { PlaceRedirect } from '../../place'

/** The section's page where it is open in place, as the rail page's routes would open it: the start, an environment's
 *  page, or its Overview for an address it has no page at. */
export function InfrastructuresPageAt() {
  const at = useInfrastructuresPageAt()
  const Page = at.page
  return (
    <Suspense
      fallback={
        <Center flex={1} py="xl">
          <Spinner />
        </Center>
      }
    >
      {at.isStart ? <InfrastructuresIndex /> : Page ? <Page /> : <PlaceRedirect to={at.overviewHref} />}
    </Suspense>
  )
}
