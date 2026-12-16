"""`FeaturesOff`: a plain line for each feature the instance will run
without, and why, for the review page."""

from __future__ import annotations

from utils.instance import InstanceValues

from apps.instance.services.checks import CheckKind, CheckResult, CheckStatus

#: Setting → the line shown while it is not set.
OFF_WITHOUT = {
    'GITHUB_APP_ID': 'Repositories: GitHub is not connected, so projects cannot connect a repository.',
    'OPENAI_API_KEY': 'Voice calls: no OpenAI key is saved.',
    'SENTRY_DSN': "Error reports: no Sentry DSN is saved, so errors stay in the server's logs.",
}


class FeaturesOff:
    @staticmethod
    def lines(checks: list[CheckResult]) -> list[str]:
        lines = [line for name, line in OFF_WITHOUT.items() if not InstanceValues.get(name)]
        lines += [
            f'{check.title}: {check.finding}'
            for check in checks
            if check.kind is CheckKind.RECOMMENDED and check.status is not CheckStatus.PASSED
        ]
        return lines
