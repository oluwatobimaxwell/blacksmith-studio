import { ConfirmModal, Flex, SettingsSectionPage, Text } from '@blacksmith/ui-kit'
import { AddMemberControl, RosterList } from '@blacksmith/common'
import type { Project } from '@blacksmith/api'
import { useMemberDisciplineChange } from '../use-member-discipline-change'
import { useMembersSection } from '../use-members-section'
import { MemberDisciplineControl } from './member-discipline-control'

/** The project's people, with the add controls for whoever may manage them. */
export function MembersContent({ project, workspaceId }: { project: Project; workspaceId: string }) {
  const section = useMembersSection(project, workspaceId)
  const disciplines = useMemberDisciplineChange(project.id)

  return (
    <SettingsSectionPage
      title="Members"
      description={
        section.canManage
          ? 'Add people from your workspace, or invite somebody new ' +
            'by email. Everyone shares the board; chats and growth ' +
            'stay individual.'
          : 'The people on this project. Only whoever manages the ' + 'project changes the roster.'
      }
    >
      <Flex direction="column" gap="lg">
        {section.canManage && (
          <AddMemberControl
            workspaceId={workspaceId}
            candidates={section.candidates}
            selectedUserId={section.selectedUserId}
            onSelectUser={section.setSelectedUserId}
            onAssign={section.onAssign}
            isAssigning={section.isAssigning}
            inviteEmail={section.inviteEmail}
            onInviteEmailChange={section.setInviteEmail}
            onInvite={section.onInvite}
            isInviting={section.isInviting}
          />
        )}
        <RosterList
          members={section.members}
          isLoading={section.isLoading}
          errorMessage={section.errorMessage}
          canManage={section.canManage}
          onRemove={section.requestRemove}
          renderDiscipline={(member) => (
            <MemberDisciplineControl
              member={member}
              disciplines={disciplines.disciplines}
              canManage={section.canManage}
              isChanging={disciplines.isChanging}
              onChange={disciplines.onChange}
            />
          )}
        />
        {section.canManage && (
          <Text variant="muted" fontSize="sm">
            Removed members keep their history and pick up where they left off if you re-assign them.
          </Text>
        )}
      </Flex>

      <ConfirmModal
        isOpen={section.confirmRemove.isOpen}
        onClose={section.confirmRemove.onClose}
        onConfirm={section.onConfirmRemove}
        isLoading={section.isRemoving}
        title="Remove this member?"
        description="They lose access to the project, but their chats and progress history are kept."
        confirmLabel="Remove member"
      />
    </SettingsSectionPage>
  )
}
