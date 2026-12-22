import type { Deployment } from '@blacksmith/api'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import { PlaceLink } from '../../place'
import { DeployDot } from './deploy-dot'
import { deploymentLine } from '../utils/deployment-line'
import { deploymentStatus } from '../utils/deployment-status'
import { deployStateNote } from '../utils/deploy-state-note'
import { deploymentTitle } from '../utils/deployment-title'

interface Props {
  deployment: Deployment
  href: string
  /** The deploy the environment serves, marked as such. */
  isLive: boolean
  /** At the row's end, such as the time of day it started, in a list by day. */
  time?: string
}

/** One of an environment's deploys as a row of a page's list: how it ended, what it deployed, and its commit, when and
 *  who in a grey line, or why it failed, with `time` at its end; it opens to its log. */
export function DeployRow({ deployment, href, isLive, time }: Props) {
  const status = deploymentStatus(deployment)
  const failed = deployment.state === 'failed'
  const note = isLive ? null : deployStateNote(deployment)
  return (
    <RecordRow
      isOnPage
      to={href}
      linkAs={PlaceLink}
      start={<DeployDot status={status} />}
      title={deploymentTitle(deployment)}
      titleAfter={
        isLive ? (
          <Text as="span" fontSize="13px" color="success">
            Live
          </Text>
        ) : (
          note && (
            <Text as="span" fontSize="13px" color={note.color}>
              {note.label}
            </Text>
          )
        )
      }
      subtitle={
        failed && deployment.error ? (
          <Text as="span" color="danger" fontSize="inherit">
            {deployment.error}
          </Text>
        ) : (
          deploymentLine(deployment, !time)
        )
      }
      end={
        time && (
          <Text as="span" fontSize="13px" color="ink.faint" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {time}
          </Text>
        )
      }
    />
  )
}
