import { Link as RouterLink } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { Flex, IconButton, Link, RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { EnvironmentNotices } from '@blacksmith/common/environments'
import { EnvironmentMark } from '@blacksmith/common/infrastructures'
import { StatusPill } from '@blacksmith/common/previews'
import { environmentTile, promotionLink } from '../../utils'

interface Props {
  environment: DeployTarget
  /** The environment before it on the road to users, which it is measured against. */
  previous?: DeployTarget
  infrastructuresHref: string
}

/** One environment as a row of the page's list: its mark, name and state, what it serves, from which commit and when,
 *  its branch and servers in a grey line with what needs seeing under it, and at the end how it stands against the one
 *  before it and the way to visit it. Its name opens its newest deploy. */
export function EnvironmentRow({ environment, previous, infrastructuresHref }: Props) {
  const tile = environmentTile(environment, infrastructuresHref)
  const { status, notices } = tile.health
  const promotion = previous ? promotionLink(previous, environment) : null
  return (
    <RecordRow
      isOnPage
      start={<EnvironmentMark kind={environment.kind} size={32} />}
      title={
        <Link as={RouterLink} to={tile.href} color="inherit">
          {environment.name}
        </Link>
      }
      titleAfter={<StatusPill status={status} isPlain />}
      subtitle={
        <>
          <Text as="span" display="block" color="inherit" noOfLines={1} title={tile.line}>
            {tile.line}
            {tile.servers && (
              <Text as="span" color={tile.servers.isShort ? 'warning' : 'inherit'}>
                {` · ${tile.servers.text}`}
              </Text>
            )}
          </Text>
          <EnvironmentNotices notices={notices} />
        </>
      }
      end={
        <Flex align="center" gap="sm">
          {promotion?.tone && (
            <Text as="span" fontSize="13px" color={promotion.tone} whiteSpace="nowrap">
              {promotion.label}
            </Text>
          )}
          {environment.live?.url && (
            <Tooltip label="Visit" openDelay={300}>
              <IconButton
                as="a"
                href={environment.live.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${environment.name}`}
                icon={<ExternalLink size={14} aria-hidden />}
                variant="ghost"
                size="sm"
              />
            </Tooltip>
          )}
        </Flex>
      }
    />
  )
}
