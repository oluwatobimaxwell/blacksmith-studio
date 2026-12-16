import { CheckCircle2, GitMerge } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { MemberWorkRow as Member } from '@blacksmith/api'
import { Avatar, Badge, Flex, RecordRow, Text } from '@blacksmith/ui-kit'
import { MEMBER_STATE_INTENT, MEMBER_STATE_LABEL } from '@blacksmith/common'
import { IconCount } from '@/shared/components/icon-count'
import { TEAM_ROLE_INTENT, TEAM_ROLE_LABEL } from '../../../utils/team-roles'
import { memberWorkLine, readMemberWork } from '../utils'
import { byPage } from '@/shared/utils'

interface Props {
  member: Member
  href: string
  linkState: unknown
  /** The workspace's disciplines by key, to name what they do. */
  disciplineLabels: Record<string, string>
}

/** One member: who they are, what they are on, what they do and where, their week in tasks done and pull requests merged, and how
 *  they stand. Someone invited or not yet started has no week to show. */
export function MemberWorkRow({ member, href, linkState, disciplineLabels }: Props) {
  const reading = readMemberWork(member)
  const work = memberWorkLine(member, disciplineLabels)

  return (
    <RecordRow
      to={href}
      state={linkState}
      title={member.name}
      titleLines={1}
      start={<Avatar size="sm" name={member.name} src={member.avatar_url || undefined} />}
      subtitle={
        <Flex direction="column" gap="2px" minW={0}>
          <Text as="span" fontSize="12.5px" color={reading.isWarning ? 'warning' : 'ink.muted'} noOfLines={1}>
            {reading.line}
          </Text>
          {work && (
            <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1}>
              {work}
            </Text>
          )}
        </Flex>
      }
      end={
        <Flex align="center" gap="lg" flexShrink={0}>
          {member.role !== 'member' && (
            <Badge intent={TEAM_ROLE_INTENT[member.role]}>{TEAM_ROLE_LABEL[member.role]}</Badge>
          )}
          {reading.showsWeek && (
            <Flex align="center" gap="lg" sx={byPage({ base: { display: 'none' }, md: { display: 'flex' } })}>
              <IconCount icon={CheckCircle2} count={member.tasks_done} label={reading.doneLabel} />
              <IconCount icon={GitMerge} count={member.prs_merged} label={reading.mergedLabel} />
            </Flex>
          )}
          {/* One width for every state, so the week's figures line up down the list. */}
          <Box w="104px" textAlign="right">
            <Badge intent={MEMBER_STATE_INTENT[reading.state]}>{MEMBER_STATE_LABEL[reading.state]}</Badge>
          </Box>
        </Flex>
      }
    />
  )
}
