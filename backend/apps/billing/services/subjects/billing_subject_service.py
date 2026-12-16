"""`BillingSubjectService`: which workspace pays for an action.

Every billable action charges a workspace: the project's, or, outside any
project, the caller's own default one.
"""

from __future__ import annotations

from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['BillingSubjectService']


class BillingSubjectService:
    def for_organization(self, organization) -> BillingSubject:
        return BillingSubject(organization=organization)

    def subject_org_for_user(self, user):
        """The workspace that pays for what the user does outside a
        project: their default one (`DefaultOrganizationService.default_for`).
        Raises `WorkspaceSetupRequired` for a user with none; it never
        creates one."""
        from apps.organizations.services import DefaultOrganizationService
        return DefaultOrganizationService.require_for(user)

    def for_user_subject(self, user) -> BillingSubject:
        """Sugar for `for_organization(subject_org_for_user(user))`."""
        return self.for_organization(self.subject_org_for_user(user))

    def for_project(self, user, project) -> BillingSubject:
        """Resolve who pays for an action performed inside a project.
        A project always lives in an org — personal or team — so the
        answer is deterministic. Falls back to the caller's personal
        org when a caller doesn't have a project in hand."""
        if project is not None:
            return self.for_organization(project.organization)
        return self.for_user_subject(user)

    def payer_org_for(self, user, project):
        """Same answer as `for_project`, resolved read-only: returns
        the paying `Organization` or None, and never provisions a
        personal workspace.

        Attribution asks this. It has to agree with `for_project` or a
        row lands on a different org than the wallet that funded it,
        but it runs on every LLM call and must not write."""
        from apps.organizations.services import DefaultOrganizationService

        if project is not None:
            return project.organization
        if user is None:
            return None
        return DefaultOrganizationService.default_for(user)

    def from_ref(self, ref) -> BillingSubject:
        """Resolve a `SubjectRef` (carried on webhook events) back to
        a `BillingSubject`. Legacy `kind='user'` refs from webhooks
        replayed pre-unification are translated to the user's personal
        org so they land on the right row."""
        from apps.organizations.models import Organization
        from apps.users.models import CustomUser

        if ref is None:
            raise ValueError(
                'SubjectRef is None — event has no subject metadata.',
            )
        if ref.kind == 'user':
            return self.for_user_subject(CustomUser.objects.get(pk=ref.id))
        return self.for_organization(Organization.objects.get(pk=ref.id))
