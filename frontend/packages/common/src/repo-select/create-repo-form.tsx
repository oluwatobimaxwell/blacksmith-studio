import { Lock, LockOpen } from 'lucide-react'
import { Flex, HStack, VStack } from '@chakra-ui/react'
import { Alert, Button, Field, Link, Skeleton, TextField } from '@blacksmith/ui-kit'
import { ScopeSelector, type GithubRepo } from '../github'
import { GithubAccessPrompt } from './github-access-prompt'
import { VisibilityChoice } from './visibility-choice'
import { describeRepoName, REPO_NAME_RULE } from './utils'
import { useCreateRepoForm, type CreateRepoFormStatus } from './hooks/use-create-repo-form'

interface CreateRepoFormProps {
  /** Selected straight away: someone who just made a repo means to
   *  use it. */
  onCreated: (repo: GithubRepo) => void
  onCancel: () => void
  cancelLabel?: string
  hideCancel?: boolean
  submitLabel?: string
  /** A suggested name, swapped for a free variant before it is shown
   *  when they already hold one by that name. */
  initialName?: string
  /** Lets a surface submit the form from its own button, with
   *  `<Button type="submit" form={formId}>`. */
  formId?: string
  /** Hidden where the surface submits it from its own action bar. */
  hideSubmit?: boolean
  /** Whether the form can be sent, for a surface holding the button. */
  onStatusChange?: (status: CreateRepoFormStatus) => void
}

/**
 * Making the repository. The name is checked against their GitHub
 * account as they type, so a taken one is caught here rather than by
 * the create call; the server still answers a race the same way.
 */
export function CreateRepoForm({
  onCreated,
  onCancel,
  cancelLabel = 'Cancel',
  hideCancel = false,
  submitLabel = 'Create repository',
  initialName = '',
  formId,
  hideSubmit = false,
  onStatusChange,
}: CreateRepoFormProps) {
  const form = useCreateRepoForm({ initialName, onCreated, onStatusChange })
  const showRuleError = form.trimmed.length > 0 && !form.isValid

  return (
    <VStack
      as="form"
      id={formId}
      onSubmit={(event) => {
        event.preventDefault()
        form.submit()
      }}
      align="stretch"
      spacing="md"
      flex="1"
    >
      {form.isBlocked ? (
        <GithubAccessPrompt
          installUrl={form.installation.installUrl}
          owner={form.owner}
          onRecheck={form.recheckAccess}
          isChecking={form.installation.isFetching}
        />
      ) : form.isTaken ? (
        <Alert
          intent="warning"
          title={form.isOrg ? `${form.owner} already has ${form.takenName}` : `You already have ${form.takenName}`}
        >
          <Flex gap="sm" align="center" wrap="wrap">
            {form.suggestion && (
              <Button variant="secondary" size="sm" onClick={() => form.setName(form.suggestion)}>
                Use {form.suggestion}
              </Button>
            )}
            {form.owner && (
              <Link
                href={`https://github.com/${form.owner}/${form.takenName}`}
                isExternal
                fontSize="12.5px"
                color="ink"
                textDecoration="underline"
                textUnderlineOffset="3px"
              >
                Open the one you have
              </Link>
            )}
          </Flex>
        </Alert>
      ) : (
        form.create.isError && (
          <Alert intent="danger">{form.create.errorMessage ?? "That didn't work. Try again in a moment."}</Alert>
        )
      )}

      <Field
        label="Owner"
        helper={form.isOrg ? undefined : 'Your own account, or an organisation Blacksmith is installed on.'}
      >
        <ScopeSelector
          scope={form.scope}
          scopes={form.scopes}
          isLoading={form.isScopesLoading}
          onChange={form.setScope}
          addOrganisationUrl={form.installation.installUrl || undefined}
        />
      </Field>

      {form.isSettlingDefault ? (
        <Skeleton height="64px" borderRadius="md" />
      ) : (
        <TextField
          label="New repository"
          placeholder="harbour"
          value={form.name}
          autoFocus
          onChange={(event) => form.setName(event.target.value)}
          error={showRuleError ? `${REPO_NAME_RULE} Start with a letter or number.` : undefined}
          helper={describeRepoName(form)}
        />
      )}

      <HStack spacing="sm">
        <VisibilityChoice
          isActive={form.isPrivate}
          onClick={() => form.setPrivate(true)}
          icon={<Lock size={13} aria-hidden />}
          label="Private"
          hint="Only you and the team"
        />
        <VisibilityChoice
          isActive={!form.isPrivate}
          onClick={() => form.setPrivate(false)}
          icon={<LockOpen size={13} aria-hidden />}
          label="Public"
          hint="Anyone can see it"
        />
      </HStack>

      {(!hideSubmit || !hideCancel) && (
        <Flex justify="flex-end" gap="sm" mt="auto" pt="xs">
          {!hideCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel} isDisabled={form.create.isPending}>
              {cancelLabel}
            </Button>
          )}
          {!hideSubmit && (
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              isDisabled={!form.canSubmit}
              isLoading={form.create.isPending}
              loadingText="Creating"
            >
              {submitLabel}
            </Button>
          )}
        </Flex>
      )}
    </VStack>
  )
}

export type { CreateRepoFormStatus }
