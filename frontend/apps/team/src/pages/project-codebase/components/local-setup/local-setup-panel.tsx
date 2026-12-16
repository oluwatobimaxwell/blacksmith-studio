import { useState } from 'react'
import { Flex } from '@chakra-ui/react'
import { Divider, SegmentedControl, Skeleton, Text } from '@blacksmith/ui-kit'
import { useProjectShape } from '../../hooks'
import type { SetupRoute } from '../../utils'
import { ProjectStack } from './project-stack'
import { SetupRequirements } from './setup-requirements'
import { SetupRouteSteps } from './setup-route-steps'

interface LocalSetupPanelProps {
  /** Only fetches once it is on screen, so somebody who never asks
   *  how to run it does not pay a request for the answer. */
  isOpen: boolean
  projectId: string
  repoFullName: string | null | undefined
}

/**
 * How to run this on your own machine.
 *
 * Reading the code in a browser is not working on it, and an
 * apprentice on a guided build has never had it locally — the
 * repository was made for them and the starter code was pushed into
 * it while they watched. Nothing in the product said what to type
 * next.
 *
 * Three things, in the order somebody needs them. What the project is
 * written in, because the commands below only make sense once that is
 * known and because nothing else in the product has ever said it.
 * What has to be on the machine first, which used to be an aside on
 * one step of one route. Then the steps themselves.
 *
 * All of it comes out of the repository's own
 * `blacksmith.config.json`, read through the same endpoint the file
 * viewer uses, so it says what this project actually is rather than
 * what a fullstack project usually is. No new backend: the explorer
 * can already read a file, and this is a file.
 *
 * Two routes where there is a config, on a segmented control rather
 * than tabs. Tabs read as sections of one document; this is one
 * destination reached two ways, and a switch is what says that. The
 * CLI is two commands and leads because of it, but it is a global npm
 * install, and somebody who would rather not add one to their machine
 * should not have to work out the long way from scratch — so the long
 * way is right there, with the paths that are correct for this
 * project's shape.
 *
 * The page's right panel rather than a drawer over it: the steps are
 * read alongside the code they are about, and somebody following them
 * in a terminal wants both on screen at once. A drawer would put the
 * file underneath the thing explaining it.
 */
export function LocalSetupPanel({ isOpen, projectId, repoFullName }: LocalSetupPanelProps) {
  const { isLoading, isScaffold, stack, requirements, routes } = useProjectShape({
    projectId,
    repoFullName,
    isEnabled: isOpen,
  })
  const [routeId, setRouteId] = useState<SetupRoute['id']>('cli')

  if (isLoading) {
    return (
      <Flex direction="column" gap="lg" px="lg" py="lg">
        <Skeleton h="80px" borderRadius="md" />
        <Skeleton h="140px" borderRadius="md" />
      </Flex>
    )
  }

  // One route means a repository somebody brought themselves. A tab
  // strip with a single tab is chrome around nothing, and a stack we
  // cannot read is worse than no stack at all.
  if (!isScaffold) {
    return (
      <Flex direction="column" gap="xl" px="lg" py="lg">
        <SetupRouteSteps route={routes[0]!} />
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.65">
          This repository was not created from a Blacksmith starter, so how it runs is yours to know. Its README is
          usually where that lives.
        </Text>
      </Flex>
    )
  }

  // Falls back rather than trusting the held id: the routes arrive
  // after the config does, and a panel opened before it lands would
  // otherwise hold a selection pointing at nothing.
  const active = routes.find((route) => route.id === routeId) ?? routes[0]!

  return (
    <Flex direction="column" gap="xl" px="lg" py="lg">
      <ProjectStack halves={stack} heading="What this is built with" />
      <Divider />
      <SetupRequirements requirements={requirements} />
      <Divider />
      <SegmentedControl
        size="sm"
        ariaLabel="How to run this project"
        options={routes.map((route) => ({
          value: route.id,
          label: route.label,
        }))}
        value={active.id}
        onChange={setRouteId}
      />
      <SetupRouteSteps route={active} />
    </Flex>
  )
}
