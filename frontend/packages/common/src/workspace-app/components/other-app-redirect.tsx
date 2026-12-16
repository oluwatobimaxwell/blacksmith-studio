import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Center } from '@chakra-ui/react'
import { Spinner } from '@blacksmith/ui-kit'
import { useWorkspaceApp } from '../workspace-app-provider'
import { otherAppUrl } from '../utils'

interface Props {
  /** The page on the other app. Defaults to this same page, which both apps address the same way. */
  path?: string
}

/** Sends this page to the other app, which is where what it names lives. */
export function OtherAppRedirect({ path }: Props) {
  const app = useWorkspaceApp()
  const { pathname, search, hash } = useLocation()
  const target = otherAppUrl(app, path ?? `${pathname}${search}${hash}`)

  useEffect(() => {
    window.location.replace(target)
  }, [target])

  return (
    <Center minH="screen">
      <Spinner size="md" />
    </Center>
  )
}
