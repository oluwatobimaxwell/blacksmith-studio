"""`SetupFinish`: Finish setup. Runs the required checks again; when they pass
and every required step is done, makes the first workspace, owned by the
owner, and marks the instance set up, which closes the setup endpoints."""

from __future__ import annotations

from django.db import transaction

from apps.organizations.enums import OrganizationKind
from utils.spoken_list import spoken_list

from apps.instance.exceptions import SetupRefused
from apps.instance.models import InstanceSettings
from apps.instance.services.checks import CheckContext, CheckKind, InstanceChecks
from apps.instance.services.setup.setup_progress import SetupProgress


class SetupFinish:
    def finish(self, context: CheckContext):
        row = InstanceSettings.load()
        missing = SetupProgress.missing_steps(row.steps_done)
        if missing:
            raise SetupRefused({'steps': f'Finish these steps first: {spoken_list([step.label for step in missing])}.'})
        failing = [check for check in InstanceChecks().run(context=context, kind=CheckKind.REQUIRED) if check.blocks_setup]
        if failing:
            raise SetupRefused({'checks': f'These checks fail: {spoken_list([check.title for check in failing])}.'})
        return self._make_workspace(row)

    @staticmethod
    @transaction.atomic
    def _make_workspace(row: InstanceSettings):
        from apps.billing.services import BillingDefaultsService
        from apps.organizations.services.organization_service import OrganizationService

        owner = row.owner
        workspace = OrganizationService().create_workspace(
            owner=owner, kind=OrganizationKind.TEAM, name=row.workspace_name, billing_email=owner.email,
        )
        BillingDefaultsService().seed_for_organization(workspace, created_by=owner)
        row.is_set_up = True
        row.save(update_fields=['is_set_up', 'updated_at'])
        return workspace
