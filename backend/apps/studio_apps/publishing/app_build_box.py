"""`AppBuildBox` — a container of the sandbox image, for one build of a Studio app's latest save to publish."""

from __future__ import annotations

import logging
from pathlib import Path

from apps.sandboxes.enums import OperationKind, SandboxImage
from apps.sandboxes.services.one_off_box import OneOffBox
from apps.sandboxes.services.sandbox_service import SandboxService
from apps.studio_apps.exceptions import AppBuildFailed
from services.developer.container import AgentSandbox, ContainerError
from services.developer.container.spec import WORKSPACE

__all__ = ['AppBuildBox']

logger = logging.getLogger(__name__)

#: On the box's own volume, the one place its user may write.
FOLDER = Path(f'{WORKSPACE}/build/app')
SOURCE_ZIP = f'{WORKSPACE}/build/source.zip'
BUNDLE_ZIP = f'{WORKSPACE}/build/bundle.zip'


class AppBuildBox(OneOffBox):
    """A container of its own, with no repository and no agent, gone when the build is: the app's code arrives from its
    save's signed link and leaves as a new save and a bundle, each put straight into the bucket, through the sandbox's
    own app folder steps."""

    IMAGE = SandboxImage.AGENT
    KIND = OperationKind.APP_BUILD

    def _started(self) -> None:
        self._box = AgentSandbox(
            handle=self._handle, engine=self._engine, cwd=Path(WORKSPACE), ref=SandboxService.ref_for(self._record)
        )
        self._marked = ''

    def _busy(self) -> Exception:
        return AppBuildFailed('No machine is free to build the app on. Publish again in a moment.')

    def _not_started(self) -> Exception:
        return AppBuildFailed('A machine to build the app on could not be started. Publish again to retry.')

    def _failed(self, failure: str) -> Exception:
        return AppBuildFailed(failure)

    # ── the steps ──────────────────────────────────────────────────

    def unpack(self, url: str, save: str) -> None:
        """The save at `url` in the app's folder, with the apps packages linked in."""
        try:
            self._box.unpack_app(FOLDER, url, save=save)
        except ContainerError as exc:
            raise self._step_failed("The app's code could not be read.", exc) from exc
        self._marked = self._box.app_mark(FOLDER)[1]

    def set_version(self, version: str) -> None:
        from services.developer.container.app_folder_scripts import SET_VERSION

        self._run(['sh', '-c', SET_VERSION, str(FOLDER), version], "The app's manifest.json could not be written.")

    def pack_source(self, *, author: str, email: str) -> tuple[str, int] | None:
        """What changed since the unpack, committed and packed as a new save at `SOURCE_ZIP`: its commit and size, or
        None when nothing did."""
        try:
            saved = self._box.save_app(FOLDER, SOURCE_ZIP, author=author, email=email, since=self._marked)
        except ContainerError as exc:
            raise self._step_failed("The app's code could not be saved.", exc) from exc
        if saved is None or saved[1] is None:
            return None
        return saved[0], saved[1]

    def bundle(self) -> int:
        """The app's bundle built at `BUNDLE_ZIP` by the CLI: its size. What the CLI said, when it refused, is the
        admin's to read: it is about their app's code."""
        from services.developer.container.app_folder_scripts import BUNDLE_APP

        code, output = self._engine.run_in(self._handle, ['sh', '-c', BUNDLE_APP, str(FOLDER), BUNDLE_ZIP])
        said = output.strip()
        if code != 0 or not said.isdigit():
            logger.info('app build: the bundle was refused in %s: %s', self._handle.name, said[-500:])
            raise AppBuildFailed(f"The app couldn't be built: {said[-300:] or 'the build stopped.'}")
        return int(said)

    def put(self, path: str, url: str) -> None:
        try:
            self._box.put_file(path, url, content_type='application/zip')
        except ContainerError as exc:
            raise self._step_failed('The built app could not be stored.', exc) from exc

    @staticmethod
    def _step_failed(failure: str, exc: ContainerError) -> AppBuildFailed:
        logger.warning('app build: %s', exc)
        return AppBuildFailed(failure)
