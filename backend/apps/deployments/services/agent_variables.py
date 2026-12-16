"""`AgentVariables` — a teammate adding, changing and removing an environment's variables, in words, as the developer
does on its Variables page in Infrastructures. Never a secret: the person sets those themselves."""

from __future__ import annotations

from typing import Any

from apps.previews.models import PreviewVariable
from apps.previews.services import PreviewError, PreviewVariables

from apps.deployments.enums import EnvironmentKind
from apps.deployments.models import DeployTarget
from apps.deployments.services.target_variable_listing import TargetVariableListing
from apps.deployments.services.target_variable_preview import TargetVariablePreview
from apps.deployments.services.target_variables import TargetVariables

__all__ = ['AgentVariables']

#: What a teammate is told when a variable is, or should be, a secret.
SET_IT_YOURSELF = (
    'Ask the developer to set it themselves, as a secret, on the Variables page in Infrastructures: you never set or '
    'change a secret.'
)


class AgentVariables:
    def __init__(self, target: DeployTarget, user: Any) -> None:
        self._target = target
        self._project = target.setup.project
        self._user = user

    def listing(self) -> str:
        """Its own and the shared ones by name, each value as written and, for one with a reference, what it gives
        here; a secret's value hidden."""
        listing = TargetVariables(self._target).listing()
        resolved = {each.key: each for each in TargetVariablePreview(self._target).resolved(listing)}

        def shown(each: PreviewVariable) -> str:
            if each.is_secret:
                return f'{each.key} = (secret, hidden)'
            found = resolved.get(each.key)
            if found is None or found.is_hidden:
                return f'{each.key} = {each.value}'
            if found.problem:
                return f'{each.key} = {each.value}  (cannot be resolved here: {found.problem})'
            return f'{each.key} = {each.value}  (gives {found.value})'

        name = self._target.name
        return (
            f'{name} only:\n' + ('\n'.join(shown(each) for each in listing.own) or '(none)')
            + '\n\nShared with every environment:\n' + ('\n'.join(shown(each) for each in listing.shared) or '(none)')
            + f'\n\n{name}\'s own win over a shared one of the same name. Every service it deploys receives these.'
        )

    def set_problem(self, key: str, value: str, *, shared: bool) -> tuple[str, int] | None:
        """Why it cannot be set, with its status: a secret is left alone, and one whose references cannot be resolved
        here is not saved. None when it can be."""
        key = key.strip()
        listing = TargetVariables(self._target).listing()
        found = self._find(listing, key, shared=shared)
        if found is not None and found.is_secret:
            return f'{key} is a secret. {SET_IT_YOURSELF}', 409
        problem = TargetVariablePreview(self._target).problem(key, value, listing)
        if problem:
            return f'{key} was not set: {problem} Read `references` for the ones {self._target.name} can use.', 400
        return None

    def remove_problem(self, key: str, *, shared: bool) -> tuple[str, int] | None:
        """Why it cannot be removed, with its status: none such, or a secret. None when it can be."""
        key = key.strip()
        found = self._find(TargetVariables(self._target).listing(), key, shared=shared)
        if found is None:
            return f'No variable {key} is set {self._where(shared)}. Read `variables` for the ones there are.', 404
        if found.is_secret:
            return f'{key} is a secret. Ask the developer to remove it themselves on the Variables page in Infrastructures.', 409
        return None

    def set(self, key: str, value: str, *, shared: bool) -> tuple[str, int]:
        """Added, or its value changed, unless `set_problem` says why not."""
        problem = self.set_problem(key, value, shared=shared)
        if problem is not None:
            return problem
        key = key.strip()
        found = self._find(TargetVariables(self._target).listing(), key, shared=shared)
        try:
            if found is None:
                TargetVariables(self._target).create(key=key, value=value, is_secret=False, shared=shared, user=self._user)
            else:
                PreviewVariables().update(self._project, str(found.pk), value=value, user=self._user)
        except PreviewError as exc:
            return f'{key} was not set: {exc}', 400
        return f'{"Added" if found is None else "Changed"} {key} {self._where(shared)}. {self._redeploy()}', 200

    def remove(self, key: str, *, shared: bool) -> tuple[str, int]:
        problem = self.remove_problem(key, shared=shared)
        if problem is not None:
            return problem
        key = key.strip()
        found = self._find(TargetVariables(self._target).listing(), key, shared=shared)
        PreviewVariables().delete(self._project, str(found.pk))
        return f'Removed {key} {self._where(shared)}. {self._redeploy()}', 200

    @staticmethod
    def _find(listing: TargetVariableListing, key: str, *, shared: bool) -> PreviewVariable | None:
        return next((each for each in (listing.shared if shared else listing.own) if each.key == key), None)

    def _where(self, shared: bool) -> str:
        return 'for every environment' if shared else f'for {self._target.name}'

    def _redeploy(self) -> str:
        if self._target.kind == EnvironmentKind.FEATURE:
            return 'Each branch gets it on its next deploy.'
        return f'The running services see it once {self._target.name} is deployed again.'
