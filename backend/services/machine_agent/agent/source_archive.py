"""`SourceArchive` — a commit's code, downloaded as GitHub's tarball and unpacked in place of the last one."""

from __future__ import annotations

import shutil
import tarfile
import urllib.request
from pathlib import Path

__all__ = ['SourceArchive']

DOWNLOAD_SECONDS = 120


class SourceArchive:
    def __init__(self, url: str) -> None:
        self._url = url

    def unpack(self, folder: Path) -> None:
        """Into `folder`, replacing what was there only once the whole archive is in. GitHub puts everything under
        one top folder (`owner-repo-sha/`), which is left out."""
        incoming = folder.with_name(folder.name + '.incoming')
        shutil.rmtree(incoming, ignore_errors=True)
        incoming.mkdir(parents=True)
        with urllib.request.urlopen(self._url, timeout=DOWNLOAD_SECONDS) as response:
            self.extract(response, incoming)
        old = folder.with_name(folder.name + '.old')
        shutil.rmtree(old, ignore_errors=True)
        if folder.exists():
            folder.rename(old)
        incoming.rename(folder)
        shutil.rmtree(old, ignore_errors=True)

    @staticmethod
    def extract(stream, folder: Path) -> None:
        with tarfile.open(fileobj=stream, mode='r|gz') as tar:
            for member in tar:
                member.name = SourceArchive.below_top(member.name)
                if member.islnk():
                    member.linkname = SourceArchive.below_top(member.linkname)
                if member.name:
                    # The `data` filter refuses absolute paths, `..` and links leading out of the folder.
                    tar.extract(member, folder, filter='data')

    @staticmethod
    def below_top(path: str) -> str:
        return path.partition('/')[2]
