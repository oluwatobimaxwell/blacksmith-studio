"""`DeployLayout` — where a Compose project's deploys live on the server: its code, and the files we add beside it."""

from __future__ import annotations

import shutil
from pathlib import Path

__all__ = ['DeployLayout']


class DeployLayout:
    """In `<deploys>/<name>/`, at the same path on the server as in the runner's container, so a Compose file's bind
    mounts (`./data`) mean the same place to Docker."""

    def __init__(self, deploys: Path, name: str) -> None:
        self.folder = deploys / name

    @property
    def source(self) -> Path:
        """The code of the release it runs now; the single folder runners before releases kept, until one deploys."""
        current = self._current.read_text().strip() if self._current.is_file() else ''
        return self.releases / current if current else self.folder / 'source'

    @property
    def releases(self) -> Path:
        """One folder of code per commit deployed. A container mounting part of it keeps the folder it started with,
        so a new commit in a new folder changes its mounts and Compose starts it again on the new code; the old one
        stays whole for whatever still runs from it."""
        return self.folder / 'releases'

    def release(self, name: str) -> Path:
        return self.releases / name

    def make_current(self, release: Path) -> None:
        """What it runs now, once a deploy of `release` succeeded: the release before it kept, every other taken away,
        with the single folder of runners before releases."""
        before = self.source
        pending = self._current.with_name(self._current.name + '.new')
        pending.write_text(release.name)
        pending.replace(self._current)
        kept = {release.name, before.name}
        for each in self.releases.iterdir():
            if each.name not in kept:
                shutil.rmtree(each, ignore_errors=True)
        shutil.rmtree(self.folder / 'source', ignore_errors=True)

    @property
    def _current(self) -> Path:
        return self.folder / 'current'

    @property
    def override(self) -> Path:
        """Routes its web services through the router: kept between deploys."""
        return self.folder / 'blacksmith.override.yml'

    @property
    def environment(self) -> Path:
        """Hands each service its variables while a deploy runs; removed after."""
        return self.folder / 'blacksmith.environment.yml'

    @property
    def images(self) -> Path:
        """Names each service it builds after its image in the registry, for a stack: kept between deploys."""
        return self.folder / 'blacksmith.images.yml'

    @property
    def tuning(self) -> Path:
        """What its deploy target sets: replicas, resources, rolling updates. Written each deploy that has some."""
        return self.folder / 'blacksmith.tuning.yml'

    @property
    def stack(self) -> Path:
        """The stack file a deploy across nodes hands Swarm; removed after, as it holds the variables."""
        return self.folder / 'blacksmith.stack.json'
