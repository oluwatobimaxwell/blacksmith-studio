"""The git gate: a sandbox's only way to GitHub."""

from __future__ import annotations

import base64
import gzip
import io
from types import SimpleNamespace

import httpx
from django.test import SimpleTestCase, TestCase

from services.developer.container import RepoNotReady

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.git_gate import GitGate, GitGrants, PushCommands, PushPolicy, PushRefused, RepoBranches
from apps.sandboxes.services.git_gate.body_reader import BodyReader
from apps.sandboxes.__tests__._factories import seed_task

OLD, NEW = 'a' * 40, 'b' * 40


def pkt(line: str) -> bytes:
    data = line.encode()
    return f'{len(data) + 4:04x}'.encode() + data


def push_body(*refs: str, new: str = NEW, pack: bytes = b'PACK-bytes') -> bytes:
    lines = [pkt(f'{OLD} {new} {refs[0]}\0report-status side-band-64k')]
    lines += [pkt(f'{OLD} {new} {ref}') for ref in refs[1:]]
    return b''.join(lines) + b'0000' + pack


class PushCommandsTests(SimpleTestCase):
    def test_should_read_the_commands_and_stop_at_the_pack(self) -> None:
        body = io.BytesIO(push_body('refs/heads/feat/x'))

        commands, head = PushCommands.read(body.read)

        self.assertEqual([c.ref for c in commands], ['refs/heads/feat/x'])
        self.assertEqual(body.read(), b'PACK-bytes')
        self.assertTrue(head.endswith(b'0000'))

    def test_should_refuse_a_body_that_is_not_a_push(self) -> None:
        with self.assertRaises(PushRefused):
            PushCommands.read(io.BytesIO(b'zzzz not git').read)


def github_api(*, protected: tuple[str, ...] = (), fails: bool = False):
    def answer(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if fails:
            return httpx.Response(500)
        if path == '/repos/acme/atlas':
            return httpx.Response(200, json={'default_branch': 'main'})
        if path.startswith('/repos/acme/atlas/branches/'):
            name = path.rsplit('/', 1)[1].replace('%2F', '/')
            return httpx.Response(200, json={'protected': name in protected}) if name != 'brand-new' else httpx.Response(404)
        return httpx.Response(404)
    return httpx.MockTransport(answer)


def grant_for(*, branch: str = 'agent/abc', base: str = '', pushed: tuple[str, ...] = ()):
    sandbox = SimpleNamespace(
        session=SimpleNamespace(base_branch=base), pushed_branches=list(pushed), save=lambda **kwargs: None,
    )
    return SimpleNamespace(pk=1, branch=branch, sandbox=sandbox, project=SimpleNamespace(repo_full_name='acme/atlas'))


class PushPolicyTests(SimpleTestCase):
    def _check(self, *refs: str, grant=None, new: str = NEW, transport=None) -> None:
        commands, _ = PushCommands.read(io.BytesIO(push_body(*refs, new=new)).read)
        branches = RepoBranches(repo='acme/atlas', credential='t', transport=transport or github_api(protected=('release',)))
        PushPolicy().check(commands, grant=grant or grant_for(), branches=branches)

    def test_should_allow_the_chats_branch_and_any_new_one(self) -> None:
        self._check('refs/heads/agent/abc', 'refs/heads/agent/abc-backlog-001', 'refs/heads/brand-new')

    def test_should_refuse_the_default_branch(self) -> None:
        with self.assertRaisesMessage(PushRefused, 'main is kept from this run'):
            self._check('refs/heads/agent/abc', 'refs/heads/main')

    def test_should_refuse_the_chats_base_branch(self) -> None:
        with self.assertRaisesMessage(PushRefused, 'develop is kept'):
            self._check('refs/heads/develop', grant=grant_for(base='develop'))

    def test_should_refuse_a_branch_github_protects(self) -> None:
        with self.assertRaisesMessage(PushRefused, 'release is kept'):
            self._check('refs/heads/release')

    def test_should_refuse_tags(self) -> None:
        with self.assertRaisesMessage(PushRefused, 'Only branches'):
            self._check('refs/tags/v1')

    def test_should_push_nothing_when_github_cannot_say_what_is_protected(self) -> None:
        with self.assertRaisesMessage(PushRefused, 'nothing was pushed'):
            self._check('refs/heads/brand-new', transport=github_api(fails=True))

    def test_should_delete_only_a_branch_the_sandbox_pushed(self) -> None:
        grant = grant_for(pushed=('agent/abc-backlog-001',))
        self._check('refs/heads/agent/abc-backlog-001', grant=grant, new='0' * 40)

        with self.assertRaisesMessage(PushRefused, 'was not pushed from this chat'):
            self._check('refs/heads/someone-else', grant=grant, new='0' * 40)
        with self.assertRaisesMessage(PushRefused, 'was not pushed from this chat'):
            self._check('refs/heads/agent/abc', grant=grant, new='0' * 40)

    def test_should_refuse_a_grant_without_a_branch(self) -> None:
        with self.assertRaisesMessage(PushRefused, 'push nothing'):
            self._check('refs/heads/brand-new', grant=grant_for(branch=''))

    def test_should_remember_what_was_pushed_and_forget_what_was_deleted(self) -> None:
        grant = grant_for(pushed=('old',))
        pushed, _ = PushCommands.read(io.BytesIO(push_body('refs/heads/new')).read)
        deleted, _ = PushCommands.read(io.BytesIO(push_body('refs/heads/old', new='0' * 40)).read)

        PushPolicy.remember(pushed, grant=grant)
        PushPolicy.remember(deleted, grant=grant)

        self.assertEqual(grant.sandbox.pushed_branches, ['new'])


class BodyReaderTests(SimpleTestCase):
    def test_should_unzip_a_gzipped_body(self) -> None:
        raw = push_body('refs/heads/feat/x')
        reader = BodyReader(io.BytesIO(gzip.compress(raw)).read, gzipped=True)

        self.assertEqual(b''.join([reader.read(10), *reader.rest()]), raw)


class _Grants:
    def __init__(self, grant) -> None:
        self._grant = grant

    def find(self, token):
        return self._grant if token == 'good' else None


class _Credential:
    def token_for(self, grant):
        return 'gh-secret'


class GitGateTests(SimpleTestCase):
    def setUp(self) -> None:
        self.sent: list[httpx.Request] = []

        api = github_api()

        def github(request: httpx.Request) -> httpx.Response:
            if request.url.host == 'api.github.com':
                return api.handle_request(request)
            self.sent.append(request)
            request.read()
            return httpx.Response(200, headers={'content-type': 'application/x-git-result'}, stream=httpx.ByteStream(b'ok'))

        grant = grant_for(branch='feat/x')
        self.gate = GitGate(grants=_Grants(grant), credential=_Credential(), transport=httpx.MockTransport(github))

    def _handle(self, *, token='good', path='acme/atlas.git/git-upload-pack', method='POST', service='',
                body=b'', headers=None):
        reply = self.gate.handle(
            token=token, path=path, method=method, service=service,
            headers=headers or {'content-type': 'application/x-git-upload-pack-request'},
            read=io.BytesIO(body).read,
        )
        content = reply.body if isinstance(reply.body, bytes) else b''.join(reply.body)
        return reply.status, content

    def test_should_not_admit_a_token_it_does_not_know(self) -> None:
        status, _ = self._handle(token='stolen')

        self.assertEqual(status, 404)
        self.assertEqual(self.sent, [])

    def test_should_only_speak_git(self) -> None:
        status, _ = self._handle(path='acme/atlas.git/objects/info/packs', method='GET')

        self.assertEqual(status, 403)

    def test_should_fetch_from_the_grants_repository_with_its_own_credential(self) -> None:
        status, _ = self._handle(body=b'0000', headers={
            'content-type': 'application/x-git-upload-pack-request', 'authorization': 'Basic c2FuZGJveA==',
        })

        request = self.sent[0]
        self.assertEqual(status, 200)
        self.assertEqual(str(request.url), 'https://github.com/acme/atlas.git/git-upload-pack')
        expected = base64.b64encode(b'x-access-token:gh-secret').decode()
        self.assertEqual(request.headers['authorization'], f'Basic {expected}')

    def test_should_take_the_repository_from_the_grant_not_the_path(self) -> None:
        self._handle(path='someone/else.git/git-upload-pack', body=b'0000')

        self.assertEqual(str(self.sent[0].url), 'https://github.com/acme/atlas.git/git-upload-pack')

    def test_should_pass_a_push_to_the_grants_branch_through_whole(self) -> None:
        body = push_body('refs/heads/feat/x')

        status, _ = self._handle(path='acme/atlas.git/git-receive-pack', body=body)

        self.assertEqual(status, 200)
        self.assertEqual(self.sent[0].read(), body)

    def test_should_refuse_a_push_to_another_branch_before_github_sees_it(self) -> None:
        status, said = self._handle(path='acme/atlas.git/git-receive-pack', body=push_body('refs/heads/main'))

        # A push result git can read, on the side-band it asked for.
        self.assertEqual(status, 200)
        self.assertIn(b'\x03main is kept from this run', said)
        self.assertEqual(self.sent, [])

    def test_should_list_refs_for_a_push_or_a_fetch_only(self) -> None:
        ok, _ = self._handle(path='acme/atlas.git/info/refs', method='GET', service='git-receive-pack')
        refused, _ = self._handle(path='acme/atlas.git/info/refs', method='GET', service='git-anything')

        self.assertEqual((ok, refused), (200, 403))
        self.assertEqual(str(self.sent[0].url), 'https://github.com/acme/atlas.git/info/refs?service=git-receive-pack')


class GitHubRefusalTests(SimpleTestCase):
    """GitHub can refuse a token it has only just minted, as "not found"."""

    def _gate(self, *statuses: int):
        answers = iter(statuses)
        self.sent: list[httpx.Request] = []
        self.waited: list[float] = []

        def github(request: httpx.Request) -> httpx.Response:
            self.sent.append(request)
            request.read()
            return httpx.Response(next(answers), stream=httpx.ByteStream(b'x'))

        grant = SimpleNamespace(pk=1, branch='feat/x', project=SimpleNamespace(repo_full_name='acme/atlas'))
        return GitGate(
            grants=_Grants(grant), credential=_Credential(),
            transport=httpx.MockTransport(github), sleep=self.waited.append,
        )

    def _reply(self, gate, *, method='GET', path='acme/atlas.git/info/refs', service='git-upload-pack'):
        reply = gate.handle(
            token='good', path=path, method=method, service=service,
            headers={'content-type': 'application/x-git-upload-pack-request'}, read=io.BytesIO(b'0000').read,
        )
        # Drained, as the view does.
        return reply.status, reply.body if isinstance(reply.body, bytes) else b''.join(reply.body)

    def _status(self, gate, **kwargs) -> int:
        return self._reply(gate, **kwargs)[0]

    def test_should_ask_again_when_github_refuses_a_read(self) -> None:
        self.assertEqual(self._status(self._gate(404, 200)), 200)
        self.assertEqual((len(self.sent), self.waited), (2, [1.0]))

    def test_should_keep_asking_for_about_twenty_seconds(self) -> None:
        self.assertEqual(self._status(self._gate(404, 404, 404, 404, 200)), 200)
        self.assertEqual(sum(self.waited), 20.0)

    def test_should_pass_the_refusal_on_when_the_api_refuses_too(self) -> None:
        self.assertEqual(self._status(self._gate(404, 404, 404, 404, 404, 404)), 404)
        self.assertEqual(str(self.sent[-1].url), 'https://api.github.com/repos/acme/atlas')

    def test_should_say_github_is_catching_up_when_the_api_sees_the_repository(self) -> None:
        status, body = self._reply(self._gate(404, 404, 404, 404, 404, 200))

        self.assertEqual(status, 503)
        self.assertIn(RepoNotReady.GATE_SAYS.encode(), body)
        self.assertEqual(self.sent[-1].headers['authorization'], 'Bearer gh-secret')

    def test_should_never_send_a_push_or_a_fetch_twice(self) -> None:
        status = self._status(self._gate(404), method='POST', path='acme/atlas.git/git-upload-pack', service='')

        self.assertEqual((status, len(self.sent)), (404, 1))


class GitGrantsTests(TestCase):
    def setUp(self) -> None:
        task = seed_task()
        task.sprint.project.repo_full_name = 'acme/atlas'
        task.sprint.project.save()
        self.sandbox = Sandbox.objects.create(project=task.sprint.project, task=task, state=SandboxState.READY)

    def test_should_open_a_grant_that_its_token_finds(self) -> None:
        opened = GitGrants().open(sandbox=self.sandbox, branch='feat/x')
        token = opened.url.split('/git-gate/', 1)[1].split('/', 1)[0]

        self.assertEqual(GitGrants().find(token).pk, opened.grant.pk)
        self.assertTrue(opened.url.endswith('/acme/atlas.git'))
        self.assertNotIn(token, opened.grant.token_hash)

    def test_should_find_nothing_once_its_sandbox_is_gone(self) -> None:
        """A worker killed mid-run never revokes its grant."""
        from apps.sandboxes.enums import SandboxState
        from apps.sandboxes.models import Sandbox

        opened = GitGrants().open(sandbox=self.sandbox, branch='feat/x')
        token = opened.url.split('/git-gate/', 1)[1].split('/', 1)[0]
        Sandbox.objects.filter(pk=self.sandbox.pk).update(state=SandboxState.FINISHED)

        self.assertIsNone(GitGrants().find(token))

    def test_should_find_nothing_once_revoked(self) -> None:
        opened = GitGrants().open(sandbox=self.sandbox, branch='feat/x')
        token = opened.url.split('/git-gate/', 1)[1].split('/', 1)[0]

        GitGrants.revoke(opened.grant)

        self.assertIsNone(GitGrants().find(token))
