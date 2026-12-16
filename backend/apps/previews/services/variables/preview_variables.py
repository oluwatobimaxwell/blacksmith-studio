"""A project's environment variables: kept sealed, checked, applied on deploy."""

from __future__ import annotations

import io

from django.db import IntegrityError, transaction
from dotenv import dotenv_values

from apps.projects.models import Project

from apps.previews.enums import VariableTarget
from apps.previews.models import PreviewVariable
from apps.previews.services.environments import PreviewEnvironments
from apps.previews.services.errors import PreviewVariableInvalid, PreviewVariableMissing
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.variables.import_result import ImportResult
from apps.previews.services.variables.managed_variables import ManagedVariables
from apps.previews.services.variables.release_variables import ReleaseVariables
from apps.previews.services.variables.variable_listing import VariableListing
from apps.previews.services.variables.variable_rules import VariableRules

__all__ = ['PreviewVariables']

#: Compose variables belong to the project's environments, not its preview.
PREVIEW_TARGETS = [value for value, _ in VariableTarget.for_previews()]


class PreviewVariables:
    def list(self, project: Project) -> VariableListing:
        variables = list(PreviewVariable.objects.filter(project=project, target__in=PREVIEW_TARGETS).order_by('target', 'key'))
        return VariableListing(
            variables=variables,
            managed=ManagedVariables().described(project),
            needs_redeploy=self._needs_redeploy(project, ReleaseVariables.of(variables)),
        )

    def create(
        self, project: Project, *, target: str, key: str, value: str, is_secret: bool, user=None, environment=None,
        deploy_target=None,
    ) -> PreviewVariable:
        """`environment`, for a Compose variable that one environment has to itself; `deploy_target`, for one that one
        kind's environments share on their infrastructure."""
        self._rules(project).check(target=target, key=key, value=value, is_secret=is_secret)
        variable = PreviewVariable(project=project, target=target, key=key, environment=environment, deploy_target=deploy_target)
        try:
            with transaction.atomic():
                self._write(variable, value=value, is_secret=is_secret, user=user)
        except IntegrityError as exc:
            raise PreviewVariableInvalid(PreviewMessages.VARIABLE_EXISTS) from exc
        return variable

    def update(
        self, project: Project, variable_id: str, *, value: str | None = None,
        is_secret: bool | None = None, user=None,
    ) -> PreviewVariable:
        variable = self._find(project, variable_id)
        secret = variable.is_secret if is_secret is None else is_secret
        if variable.is_secret and not secret and value is None:
            raise PreviewVariableInvalid(PreviewMessages.RETYPE_TO_REVEAL, field='value')
        current = variable.value if value is None else value
        self._rules(project).check(target=variable.target, key=variable.key, value=current, is_secret=secret)
        self._write(variable, value=current, is_secret=secret, user=user)
        return variable

    def delete(self, project: Project, variable_id: str) -> None:
        self._find(project, variable_id).delete()

    def import_text(
        self, project: Project, *, target: str, text: str, is_secret: bool = False, user=None, environment=None,
        deploy_target=None,
    ) -> ImportResult:
        pairs = {key: value or '' for key, value in dotenv_values(stream=io.StringIO(text)).items()}
        if not pairs:
            raise PreviewVariableInvalid(PreviewMessages.NOTHING_TO_IMPORT, field='text')
        rules = self._rules(project)
        existing = {
            one.key: one for one in PreviewVariable.objects.filter(
                project=project, target=target, environment=environment, deploy_target=deploy_target,
            )
        }
        created = updated = 0
        skipped: list[str] = []
        with transaction.atomic():
            for key, value in pairs.items():
                try:
                    rules.check(target=target, key=key, value=value, is_secret=is_secret)
                except PreviewVariableInvalid as exc:
                    skipped.append(f'{key}: {exc}')
                    continue
                variable = existing.get(key)
                if variable is None:
                    variable = PreviewVariable(
                        project=project, target=target, key=key, environment=environment, deploy_target=deploy_target,
                    )
                    created += 1
                else:
                    updated += 1
                self._write(variable, value=value, is_secret=is_secret, user=user)
        return ImportResult(created=created, updated=updated, skipped=skipped)

    def for_release(self, project: Project) -> ReleaseVariables:
        return ReleaseVariables.of(PreviewVariable.objects.filter(project=project, target__in=PREVIEW_TARGETS))

    def _rules(self, project: Project) -> VariableRules:
        return VariableRules(ManagedVariables().for_project(project))

    @staticmethod
    def _write(variable: PreviewVariable, *, value: str, is_secret: bool, user) -> None:
        variable.value = value
        variable.is_secret = is_secret
        variable.updated_by = user
        variable.save()

    @staticmethod
    def _find(project: Project, variable_id: str) -> PreviewVariable:
        variable = PreviewVariable.objects.filter(project=project, pk=variable_id).first()
        if variable is None:
            raise PreviewVariableMissing()
        return variable

    @staticmethod
    def _needs_redeploy(project: Project, current: ReleaseVariables) -> bool:
        environment = PreviewEnvironments.find(project)
        if environment is None or environment.live_release is None:
            return False
        return environment.live_release.variables_digest != current.digest
