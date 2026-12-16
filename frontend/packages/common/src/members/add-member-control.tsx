import { useState } from 'react'
import { Button, Flex, SegmentedControl, Text, TextField } from '@blacksmith/ui-kit'
import { PlanNeededGate } from '../billing/plan-needed'
import { AssignMemberControl, type AssignCandidate } from './assign-member-control'

type AddMode = 'workspace' | 'email'

export interface AddMemberControlProps {
  /** The project's workspace: an invite brings someone new into it, so
   *  it needs a plan. */
  workspaceId: string
  candidates: AssignCandidate[]
  selectedUserId: string
  onSelectUser: (value: string) => void
  onAssign: () => void
  isAssigning: boolean
  inviteEmail: string
  onInviteEmailChange: (value: string) => void
  onInvite: () => void
  isInviting: boolean
}

/**
 * One place to add somebody, two ways in: pick a person already on
 * the workspace, or invite a new one by email. A segmented switch
 * rather than two stacked forms — side by side they read as two
 * different features, and the reader has to work out which one they
 * mean.
 *
 * Without a plan (a trial that ended, a payment overdue) only the email
 * path stops: nobody new can join the workspace, but anyone already in
 * it can still be put on the project.
 */
export function AddMemberControl({
  workspaceId,
  candidates,
  selectedUserId,
  onSelectUser,
  onAssign,
  isAssigning,
  inviteEmail,
  onInviteEmailChange,
  onInvite,
  isInviting,
}: AddMemberControlProps) {
  const [mode, setMode] = useState<AddMode>('workspace')

  return (
    <Flex direction="column" gap="sm">
      <Flex justify="space-between" align="center" gap="md" wrap="wrap">
        <Text variant="eyebrow" color="ink.muted">
          Add a member
        </Text>
        <SegmentedControl<AddMode>
          size="sm"
          aria-label="How to add a member"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'workspace', label: 'From your workspace' },
            { value: 'email', label: 'By email' },
          ]}
        />
      </Flex>

      {mode === 'workspace' ? (
        <>
          <AssignMemberControl
            candidates={candidates}
            value={selectedUserId}
            onChange={onSelectUser}
            onAssign={onAssign}
            isAssigning={isAssigning}
            emptyPlaceholder="Everyone in your workspace is already on this project"
          />
          <Text variant="muted" fontSize="12px">
            They’re already on your workspace, so they’re added straight away.
          </Text>
        </>
      ) : (
        <PlanNeededGate workspaceId={workspaceId} action="invite somebody new">
          <Flex gap="sm" align="flex-end">
            <TextField
              label="Invite by email"
              type="email"
              placeholder="name@company.com"
              value={inviteEmail}
              onChange={(e) => onInviteEmailChange(e.target.value)}
              flex="1"
            />
            <Button variant="primary" onClick={onInvite} isLoading={isInviting} isDisabled={!inviteEmail.trim()}>
              Invite
            </Button>
          </Flex>
          <Text variant="muted" fontSize="12px" mt="sm">
            They join your workspace and land on this project when they accept the invite.
          </Text>
        </PlanNeededGate>
      )}
    </Flex>
  )
}
