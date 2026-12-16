"""Enough of a Redis for the runtime logs: a counter and a list, written in a pipeline and read by their script, and the
sorted set of deploys being followed."""

from __future__ import annotations

from typing import Any


class FakeRedis:
    def __init__(self) -> None:
        self.values: dict[str, Any] = {}

    def pipeline(self, transaction: bool = True) -> '_Pipeline':
        return _Pipeline(self)

    def delete(self, *keys: str) -> None:
        for key in keys:
            self.values.pop(key, None)

    def zadd(self, key: str, members: dict[str, float]) -> None:
        self.values.setdefault(key, {}).update(members)

    def zremrangebyscore(self, key: str, least: Any, most: float) -> None:
        self.values[key] = {member: score for member, score in self.values.get(key, {}).items() if score > most}

    def zscore(self, key: str, member: str) -> float | None:
        return self.values.get(key, {}).get(member)

    def zrangebyscore(self, key: str, least: float, most: Any) -> list[str]:
        held = self.values.get(key, {})
        return sorted((member for member, score in held.items() if score >= least), key=held.get)

    def register_script(self, _source: str):
        def run(keys: list[str], args: list[Any]) -> list[Any]:
            numbered = int(self.values.get(keys[0], 0))
            kept = list(self.values.get(keys[1], []))
            after = int(args[0])
            start = max(after - (numbered - len(kept)), 0) if after <= numbered else 0
            return [numbered, len(kept), kept[start:]]

        return run


class _Pipeline:
    def __init__(self, store: FakeRedis) -> None:
        self._store = store
        self._results: list[Any] = []

    def rpush(self, key: str, *values: str) -> None:
        self._store.values.setdefault(key, []).extend(values)
        self._results.append(len(self._store.values[key]))

    def ltrim(self, key: str, start: int, end: int) -> None:
        self._store.values[key] = self._store.values.get(key, [])[start:] if end == -1 else self._store.values.get(key, [])[start : end + 1]
        self._results.append(True)

    def incrby(self, key: str, amount: int) -> None:
        self._store.values[key] = int(self._store.values.get(key, 0)) + amount
        self._results.append(self._store.values[key])

    def expire(self, key: str, seconds: int) -> None:
        self._results.append(True)

    def execute(self) -> list[Any]:
        results, self._results = self._results, []
        return results
