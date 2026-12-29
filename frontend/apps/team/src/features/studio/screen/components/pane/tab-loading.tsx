import { Center } from '@chakra-ui/react'
import { Spinner } from '@blacksmith/ui-kit'

/** A tab's page while its code loads, the first time it is shown. */
export function TabLoading() {
  return (
    <Center flex={1} minH={0}>
      <Spinner />
    </Center>
  )
}
