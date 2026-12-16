"""`GitGate` — a sandbox's only way to GitHub.

A git smart-HTTP proxy with a grant in its path. The sandbox's remote
is the gate; the gate checks the grant, attaches a GitHub credential
the sandbox never holds, and forwards. Reads (clone, fetch) go through
as they are. A push is read up to its command list first and refused
unless `PushPolicy` allows every ref it changes.

The same shape as Claude Code on the web's git proxy: the credential
lives outside the box, and the box holds something that can do only
what its run is for.
"""

from __future__ import annotations

import base64
import logging
import time
from typing import Callable, Iterator

import httpx

from services.developer.container import RepoNotReady

from apps.sandboxes.services.gate_reply import GateReply
from apps.sandboxes.services.git_gate.body_reader import BodyReader
from apps.sandboxes.services.git_gate.gate_credential import GateCredential
from apps.sandboxes.services.git_gate.grants import GitGrants
from apps.sandboxes.services.git_gate.push_commands import PushCommands, PushRefused
from apps.sandboxes.services.git_gate.push_policy import PushPolicy
from apps.sandboxes.services.git_gate.repo_branches import GITHUB_API, RepoBranches

__all__ = ['GateReply', 'GitGate']

logger = logging.getLogger(__name__)

GITHUB = 'https://github.com'

#: How long to wait before asking GitHub again, after each refusal of a
#: read: about twenty seconds in all. A token GitHub has just minted can
#: be refused for that long, and for a private repository the refusal
#: reads as "not found".
RETRY_AFTER = (1.0, 3.0, 6.0, 10.0)
REFUSED = frozenset({401, 404})


#: What a sandbox may ask for: the ref listing, a fetch, a push.
ACTIONS = {
    ('GET', 'info/refs'),
    ('POST', 'git-upload-pack'),
    ('POST', 'git-receive-pack'),
}
SERVICES = ('git-upload-pack', 'git-receive-pack')

#: Passed to GitHub as git sent them. Nothing else of the sandbox's
#: request goes further, and in particular no header of its own that
#: could carry a credential.
FORWARDED = ('content-type', 'accept', 'git-protocol', 'user-agent')
#: Passed back to git.
RETURNED = ('content-type', 'content-encoding', 'cache-control')

TIMEOUT = httpx.Timeout(30.0, read=600.0, write=600.0)


class GitGate:
    def __init__(
        self,
        *,
        grants: GitGrants | None = None,
        credential: GateCredential | None = None,
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._grants = grants or GitGrants()
        self._credential = credential or GateCredential()
        self._transport = transport
        self._sleep = sleep

    def handle(
        self,
        *,
        token: str,
        path: str,
        method: str,
        service: str,
        headers: dict[str, str],
        read: Callable[[int], bytes],
    ) -> GateReply:
        grant = self._grants.find(token)
        if grant is None:
            return GateReply.said(404, 'No such repository.')
        action = path.split('.git/', 1)[1] if '.git/' in path else ''
        if (method, action) not in ACTIONS or (action == 'info/refs' and service not in SERVICES):
            return GateReply.said(403, 'The gate does not allow that.')

        credential = self._credential.token_for(grant)
        body: Iterator[bytes] | None = None
        commands = None
        if method == 'POST':
            reader = BodyReader(read, gzipped=headers.get('content-encoding', '') == 'gzip')
            if action == 'git-receive-pack':
                try:
                    commands, head = PushCommands.read(reader.read)
                    self._check(commands, grant, credential)
                except PushRefused as exc:
                    logger.warning('git gate: refused a push for grant %s — %s', grant.pk, exc)
                    reply = exc.as_git_reply()
                    if reply is None:
                        return GateReply.said(403, str(exc))
                    # Told to git as a push result, so it prints the reason
                    # rather than "the remote end hung up".
                    return GateReply(
                        status=200, headers={'content-type': 'application/x-git-receive-pack-result'}, body=reply,
                    )
                body = self._chained(head, reader.rest())
            else:
                body = reader.rest()

        url = f'{GITHUB}/{grant.project.repo_full_name}.git/{action}'
        if action == 'info/refs':
            url = f'{url}?service={service}'
        outgoing = {name: value for name, value in headers.items() if name in FORWARDED}
        outgoing['authorization'] = self._basic(credential)
        reply = self._forward(method, url, outgoing, body, repo=grant.project.repo_full_name, credential=credential)
        if commands and reply.status == 200:
            PushPolicy.remember(commands, grant=grant)
        return reply

    def _check(self, commands, grant, credential: str) -> None:
        branches = RepoBranches(repo=grant.project.repo_full_name, credential=credential, transport=self._transport)
        try:
            PushPolicy().check(commands, grant=grant, branches=branches)
        finally:
            branches.close()

    # ── the effect boundary ────────────────────────────────────────

    def _forward(
        self, method: str, url: str, headers: dict[str, str], body: Iterator[bytes] | None, *, repo: str, credential: str,
    ) -> GateReply:
        client = httpx.Client(timeout=TIMEOUT, follow_redirects=False, transport=self._transport)
        try:
            response = client.send(client.build_request(method, url, headers=headers, content=body), stream=True)
        except httpx.HTTPError:
            client.close()
            logger.warning('git gate: GitHub could not be reached for %s', repo, exc_info=True)
            return GateReply.said(502, 'GitHub could not be reached.')
        # Only a read is asked again: it carries no body, and asking twice changes nothing.
        for wait in RETRY_AFTER if method == 'GET' else ():
            if response.status_code not in REFUSED:
                break
            response.close()
            logger.info('git gate: GitHub refused %s with %s; asking again in %ss', url, response.status_code, wait)
            self._sleep(wait)
            response = client.send(client.build_request(method, url, headers=headers), stream=True)

        if method == 'GET' and response.status_code in REFUSED and self._visible(client, repo, credential):
            # The access is there and git has not caught up with it: not the
            # owner's to fix, and not a reason to fail the run.
            response.close()
            client.close()
            logger.warning('git gate: GitHub still refuses %s, though its API sees the repository', url)
            return GateReply.said(503, RepoNotReady.GATE_SAYS)

        def relayed() -> Iterator[bytes]:
            try:
                yield from response.iter_raw()
            finally:
                response.close()
                client.close()

        kept = {name: value for name, value in response.headers.items() if name.lower() in RETURNED}
        return GateReply(status=response.status_code, headers=kept, body=relayed())

    @staticmethod
    def _visible(client: httpx.Client, repo: str, credential: str) -> bool:
        """Whether GitHub's API, asked with the same credential, shows the repository."""
        try:
            answer = client.get(
                f'{GITHUB_API}/repos/{repo}',
                headers={'authorization': f'Bearer {credential}', 'accept': 'application/vnd.github+json'},
            )
        except httpx.HTTPError:
            return False
        return answer.status_code == 200

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def _chained(head: bytes, rest: Iterator[bytes]) -> Iterator[bytes]:
        yield head
        yield from rest

    @staticmethod
    def _basic(token: str) -> str:
        return 'Basic ' + base64.b64encode(f'x-access-token:{token}'.encode()).decode()

