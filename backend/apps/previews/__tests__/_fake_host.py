from __future__ import annotations


class FakeHost:
    """Stands in for `PreviewHostClient`. Answers from what it was told."""

    def __init__(self) -> None:
        self.calls: list[tuple] = []
        self.build_answer: dict = {'state': 'running', 'lines': [], 'cursor': 0}
        self.release_error: Exception | None = None
        self.hosted: list[dict] = []
        self.database_bytes: dict[str, int] = {}
        self.followed: list[dict] = []
        self.follow_error: Exception | None = None

    def ensure(self, ref, *, hostname, addons):
        self.calls.append(('ensure', ref, hostname, addons))
        return {'addons': {kind: {'host': f'pv-{ref}-{kind}', 'port': 5432 if kind == 'postgres' else 6379} for kind in addons}}

    def build(self, ref, *, release, source_url, plan, resources=None):
        self.calls.append(('build', ref, release, source_url, plan))
        return {'state': 'running'}

    def build_status(self, ref, release, *, since):
        self.calls.append(('build_status', ref, release, since))
        return self.build_answer

    def release(self, ref, *, release, hostname, services, resources=None):
        self.calls.append(('release', ref, release, hostname, services, resources))
        if self.release_error:
            raise self.release_error
        return {}

    def hold(self, ref, held):
        self.calls.append(('hold', ref, held))

    def sleep(self, ref):
        self.calls.append(('sleep', ref))

    def remove(self, ref):
        self.calls.append(('remove', ref))

    def environments(self):
        return self.hosted

    def database_sizes(self):
        return self.database_bytes

    def follow(self, ref, *, seconds):
        self.calls.append(('follow', ref, seconds))
        if self.follow_error:
            raise self.follow_error
        yield from self.followed

    def named(self, verb: str) -> list[tuple]:
        return [call for call in self.calls if call[0] == verb]
