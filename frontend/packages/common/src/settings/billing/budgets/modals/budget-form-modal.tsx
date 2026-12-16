import { useEffect, useState } from 'react'
import {
  Button,
  Flex,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  NumberField,
  SelectField,
  Text,
  useToast,
} from '@blacksmith/ui-kit'
import { getErrorMessage, type CreditBudget } from '@blacksmith/api'
import { useCreateCreditBudget, useUpdateCreditBudget } from '@blacksmith/common/queries/billing'
import { useOrgMemberOptions, useOrgProjectOptions } from '../hooks/use-budget-options'

type Scope = 'org' | 'all_members' | 'member' | 'all_projects' | 'project'

interface BudgetFormModalProps {
  isOpen: boolean
  onClose: () => void
  orgId: string | undefined
  /** When set, the modal edits this budget's limit + period; the scope
   * is fixed (re-scoping means a new budget). */
  editing: CreditBudget | null
}

function scopeOf(budget: CreditBudget): Scope {
  return (budget.scope as Scope | undefined) ?? 'org'
}

export function BudgetFormModal({ isOpen, onClose, orgId, editing }: BudgetFormModalProps) {
  const toast = useToast()
  const create = useCreateCreditBudget(orgId)
  const update = useUpdateCreditBudget(orgId)
  const memberOptions = useOrgMemberOptions(orgId)
  const projectOptions = useOrgProjectOptions(orgId)

  const [scope, setScope] = useState<Scope>('org')
  const [memberUser, setMemberUser] = useState('')
  const [projectId, setProjectId] = useState('')
  const [periodKind, setPeriodKind] = useState<'day' | 'month'>('month')
  const [limit, setLimit] = useState(1_000)

  const isEdit = editing != null
  const isSaving = create.isPending || update.isPending

  useEffect(() => {
    if (!isOpen) return
    if (editing) {
      setScope(scopeOf(editing))
      setMemberUser(editing.member_user != null ? String(editing.member_user) : '')
      setProjectId(editing.project ?? '')
      setPeriodKind(editing.period_kind === 'day' ? 'day' : 'month')
      setLimit(editing.limit)
    } else {
      setScope('org')
      setMemberUser('')
      setProjectId('')
      setPeriodKind('month')
      setLimit(1_000)
    }
  }, [isOpen, editing])

  const scopeIncomplete = (scope === 'member' && !memberUser) || (scope === 'project' && !projectId)
  const canSave = limit > 0 && !scopeIncomplete

  const onSaved = () => {
    toast({ title: isEdit ? 'Budget updated' : 'Budget created', intent: 'success' })
    onClose()
  }
  const onFailed = (error: Error) =>
    toast({
      title: "Couldn't save budget",
      description: getErrorMessage(error),
      intent: 'danger',
    })

  const save = () => {
    if (isEdit && editing) {
      update.mutate(
        { budgetId: editing.id, body: { limit, period_kind: periodKind } },
        { onSuccess: onSaved, onError: onFailed },
      )
      return
    }
    create.mutate(
      {
        scope,
        member_user: scope === 'member' ? Number(memberUser) : null,
        project: scope === 'project' ? projectId : null,
        period_kind: periodKind,
        limit,
      },
      { onSuccess: onSaved, onError: onFailed },
    )
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{isEdit ? 'Edit budget' : 'New budget'}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Flex direction="column" gap="md">
            <Text fontSize="13px" color="ink.muted" lineHeight="1.55">
              Cap how many credits can be spent in a day or month. Reaching the cap blocks further AI actions until the
              window resets. An "all members" or "all projects" cap applies to each one; a specific member/project
              budget overrides it.
            </Text>

            <SelectField
              label="Applies to"
              value={scope}
              onChange={(e) => setScope(e.target.value as Scope)}
              isDisabled={isEdit}
            >
              <option value="org">Whole workspace</option>
              <option value="all_members">All members (each)</option>
              <option value="member">A specific member</option>
              <option value="all_projects">All projects (each)</option>
              <option value="project">A specific project</option>
            </SelectField>

            {scope === 'member' && (
              <SelectField
                label="Member"
                value={memberUser}
                onChange={(e) => setMemberUser(e.target.value)}
                isDisabled={isEdit}
                placeholder="Select a member"
              >
                {memberOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            )}

            {scope === 'project' && (
              <SelectField
                label="Project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                isDisabled={isEdit}
                placeholder="Select a project"
              >
                {projectOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            )}

            <SelectField
              label="Resets"
              value={periodKind}
              onChange={(e) => setPeriodKind(e.target.value as 'day' | 'month')}
            >
              <option value="day">Every day</option>
              <option value="month">Every month</option>
            </SelectField>

            <NumberField
              label="Limit (credits)"
              value={limit}
              onChange={(_, n) => setLimit(Number.isFinite(n) ? Math.max(0, n) : 0)}
              min={0}
              step={100}
              isDisabled={isSaving}
            />
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button variant="subtle" onClick={onClose} isDisabled={isSaving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} isLoading={isSaving} isDisabled={!canSave} ml="sm">
            {isEdit ? 'Save' : 'Create budget'}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
