"""`CiFailureBrief` — the checks that failed on a pull request, written for the developer who fixes them."""

from __future__ import annotations

import logging
from typing import Any, Callable

from clients.github import GithubClient, GithubClientError

from apps.github.models import PullRequest

__all__ = ['CiFailureBrief']

logger = logging.getLogger(__name__)

#: Enough of each to see the problem, without the brief becoming the log.
MAX_ANNOTATIONS = 20
MAX_SUMMARY_CHARS = 1500


class CiFailureBrief:
    """What each failed check said about itself, as far as GitHub will let
    the App read: its report and the problems it pinned to lines, and for a
    GitHub Actions job the step it failed on and the end of its log. A check
    that cannot be read is still named, with its link."""

    def __init__(self, client_for: Callable[[int], GithubClient] = GithubClient.for_installation) -> None:
        self._client_for = client_for

    @staticmethod
    def failed(pr: PullRequest) -> list[dict[str, Any]]:
        return [check for check in pr.checks or [] if check.get('result') == 'failed']

    @staticmethod
    def running(pr: PullRequest) -> list[dict[str, Any]]:
        return [check for check in pr.checks or [] if check.get('result') == 'running']

    def write(self, pr: PullRequest) -> str:
        client = self._client_for(pr.project.github_installation_id)
        sections = [self._section(client, pr.repo_full_name, check) for check in self.failed(pr)]
        return '\n\n'.join([
            'These CI checks failed on the pull request. Read what each one reports, '
            'fix the cause in the code, and push. Do not change a check to make it pass.',
            *sections,
        ])

    def _section(self, client: GithubClient, repo: str, check: dict[str, Any]) -> str:
        lines = [f"## {check.get('name') or 'A check'}"]
        if check.get('url'):
            lines.append(f"Log: {check['url']}")
        check_id = int(check.get('id') or 0)
        if check_id:
            lines += self._report(client, repo, check_id)
            if check.get('app') == 'github-actions':
                lines += self._job(client, repo, check_id)
        return '\n'.join(lines)

    @staticmethod
    def _report(client: GithubClient, repo: str, check_id: int) -> list[str]:
        try:
            report = client.check_report(repo, check_id)
        except GithubClientError:
            logger.info('github: could not read the report of check %s on %s', check_id, repo)
            return []
        lines = []
        if report.title:
            lines.append(f'Reported: {report.title}')
        if report.summary:
            lines.append(report.summary[:MAX_SUMMARY_CHARS])
        for note in report.annotations[:MAX_ANNOTATIONS]:
            where = f'{note.path}:{note.line}' if note.path else 'somewhere in the run'
            lines.append(f'- {where} ({note.level}): {note.message}')
        return lines

    @staticmethod
    def _job(client: GithubClient, repo: str, job_id: int) -> list[str]:
        try:
            failure = client.job_failure(repo, job_id)
        except GithubClientError:
            logger.info('github: could not read the log of job %s on %s', job_id, repo)
            return []
        if failure is None:
            return []
        return [f'Failed at the step "{failure.step}". The end of its log:', '```', failure.log_tail, '```']
