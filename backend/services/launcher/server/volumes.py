"""`Volumes` — the volumes sandboxes keep their work on.

Made with a sandbox, kept while it is suspended, and moved to and from the
bucket as a stream. The archive is read and written through a container
that is created and never started, so nothing runs while it moves, and
nothing of it is written to this server's disk on the way.
"""
from __future__ import annotations

import logging
import urllib.request
from collections.abc import Iterable, Iterator
from typing import TYPE_CHECKING

from services.launcher.server.archive_cipher import ArchiveCipher
from services.launcher.server.config import config
from services.launcher.server.errors import LauncherError
from services.launcher.server.part_upload import PartUpload

if TYPE_CHECKING:
    from services.launcher.server.containers import Containers

logger = logging.getLogger(__name__)

__all__ = ['Volumes']

CHUNK_BYTES = 1 << 20


class Volumes:
    def __init__(self, containers: 'Containers') -> None:
        self._containers = containers

    def create(self, ref: str) -> None:
        """A row's volume, with our labels, so `sizes` finds it. Answers the
        one already there when a suspended sandbox resumes."""
        self._client.volumes.create(name=config.volume_for(ref), labels=config.labels_for(ref))

    def sizes(self, *, sized: bool = True) -> dict[str, int]:
        """Every sandbox volume, and only ours: its row id, and its bytes.
        Not `sized`, every size is 0 and the daemon walks no volume: Docker's
        disk usage reads every file of every one."""
        try:
            if not sized:
                found = self._client.volumes.list(filters={'label': f'{config.OWNER_LABEL}={config.OWNER_VALUE}'})
                return {(one.attrs.get('Labels') or {}).get(config.ID_LABEL, ''): 0 for one in found}
            found = self._client.df().get('Volumes') or []
        except Exception as exc:
            raise LauncherError(self._containers.reason(exc)) from exc
        sizes = {}
        for one in found:
            labels = one.get('Labels') or {}
            if config.owns(labels):
                sizes[labels.get(config.ID_LABEL, '')] = max(int((one.get('UsageData') or {}).get('Size') or 0), 0)
        return sizes

    def remove(self, ref: str) -> None:
        """Delete a row's volume, the work its sandbox kept. Never raises,
        as `Containers.remove` doesn't; one without our label is left."""
        try:
            volume = self._owned(ref)
            if volume is not None:
                volume.remove(force=True)
        except Exception as exc:
            logger.debug('launcher: could not remove volume of %s — %s', ref, self._containers.reason(exc))

    def archive(self, ref: str, *, parts: list[str], key: bytes, part_bytes: int) -> list[str]:
        """Pack, seal and upload a row's volume to `parts`, answering each
        part's ETag. The volume stays: the backend deletes it once it has
        completed the upload."""
        if self._owned(ref) is None:
            raise LauncherError(f'no sandbox volume for {ref}')
        helper = self._helper(ref, writable=False)
        try:
            stream, _ = helper.get_archive(config.WORKSPACE, chunk_size=CHUNK_BYTES)
            sealed = ArchiveCipher(key).seal(self._packed(stream))
            return PartUpload(parts, part_bytes=part_bytes, timeout=config.TRANSFER_TIMEOUT_SECONDS).send(sealed)
        except LauncherError:
            raise
        except Exception as exc:
            raise LauncherError(self._containers.reason(exc)) from exc
        finally:
            helper.remove(force=True)

    def restore(self, ref: str, *, url: str, key: bytes) -> None:
        """Download, open and unpack an archive into a fresh volume for `ref`.
        Refused while `ref` has a volume: one still in use would be written
        over under its box. Nothing is left behind when it fails."""
        self.remove(ref)
        if self._get(ref) is not None:
            raise LauncherError('this sandbox still has a volume, in use')
        self.create(ref)
        helper = self._helper(ref, writable=True)
        try:
            with urllib.request.urlopen(url, timeout=config.TRANSFER_TIMEOUT_SECONDS) as answer:
                chunks = iter(lambda: answer.read(CHUNK_BYTES), b'')
                if not helper.put_archive('/', self._unpacked(ArchiveCipher(key).open(chunks))):
                    raise LauncherError('the daemon refused the archive')
        except Exception as exc:
            self.remove(ref)
            if isinstance(exc, LauncherError):
                raise
            raise LauncherError(self._containers.reason(exc)) from exc
        finally:
            helper.remove(force=True)

    def _get(self, ref: str):
        """The volume under the row's name, whoever made it, or None."""
        try:
            return self._client.volumes.get(config.volume_for(ref))
        except Exception:
            return None

    def _owned(self, ref: str):
        """The row's volume, or None when it has none, or one we did not make."""
        volume = self._get(ref)
        if volume is None:
            return None
        if not config.owns(volume.attrs.get('Labels')):
            logger.warning('launcher: %s is not a sandbox volume, leaving it', volume.name)
            return None
        return volume

    def _helper(self, ref: str, *, writable: bool):
        """A container over the volume, created and never started: what the
        daemon's archive API reads and writes through."""
        image = config.image_for('agent')
        self._containers.ensure_image(image)
        name = f'{config.name_for(ref)}-io'
        self._containers.remove_named(name)
        return self._client.containers.create(
            image, name=name, entrypoint=['true'], network_disabled=True,
            labels={config.IO_LABEL: ref},
            volumes={config.volume_for(ref): {'bind': config.WORKSPACE, 'mode': 'rw' if writable else 'ro'}},
        )

    @staticmethod
    def _packed(chunks: Iterable[bytes]) -> Iterator[bytes]:
        import zstandard

        packer = zstandard.ZstdCompressor(level=3).compressobj()
        for chunk in chunks:
            out = packer.compress(chunk)
            if out:
                yield out
        yield packer.flush()

    @staticmethod
    def _unpacked(chunks: Iterable[bytes]) -> Iterator[bytes]:
        import zstandard

        unpacker = zstandard.ZstdDecompressor().decompressobj()
        for chunk in chunks:
            out = unpacker.decompress(chunk)
            if out:
                yield out

    @property
    def _client(self):
        return self._containers.client
