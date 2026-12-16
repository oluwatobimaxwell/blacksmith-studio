"""A commit's source, fetched from a short-lived link and made a build context."""
from __future__ import annotations

import io
import shutil
import tarfile
import tempfile
import urllib.request
from pathlib import Path, PurePosixPath
from urllib.parse import urlparse

from services.preview_host.server.config import config
from services.preview_host.server.errors import HostError

__all__ = ['SourceContext']


class SourceContext:
    SKIPPED = {'.git', 'node_modules', '__pycache__', '.venv', 'venv'}
    CHUNK = 1024 * 1024

    def __init__(self) -> None:
        self._dir = Path(tempfile.mkdtemp(prefix='preview-src-'))

    def __enter__(self) -> 'SourceContext':
        return self

    def __exit__(self, *exc) -> None:
        shutil.rmtree(self._dir, ignore_errors=True)

    @property
    def root(self) -> Path:
        return self._dir / 'tree'

    def fetch(self, url: str) -> None:
        self._check_url(url)
        archive = self._dir / 'source.tar.gz'
        limit = config.source_max_mb * 1024 * 1024
        written = 0
        try:
            with urllib.request.urlopen(url, timeout=60) as answer, archive.open('wb') as out:
                self._check_url(answer.geturl())
                while chunk := answer.read(self.CHUNK):
                    written += len(chunk)
                    if written > limit:
                        raise HostError(f'source is larger than {config.source_max_mb} MB', 413)
                    out.write(chunk)
        except HostError:
            raise
        except Exception as exc:
            raise HostError(f'could not download the source: {exc}') from exc
        self._extract(archive)

    def add(self, files: dict[str, str]) -> None:
        for relative, content in files.items():
            target = self._inside(relative)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding='utf-8')

    def tar(self) -> io.BytesIO:
        buffer = io.BytesIO()
        with tarfile.open(fileobj=buffer, mode='w') as bundle:
            bundle.add(self.root, arcname='.', filter=self._keep)
        buffer.seek(0)
        return buffer

    def _extract(self, archive: Path) -> None:
        staging = self._dir / 'staging'
        staging.mkdir()
        try:
            with tarfile.open(archive, mode='r:*') as bundle:
                bundle.extractall(staging, filter='data')
        except (tarfile.TarError, OSError) as exc:
            raise HostError(f'the source archive could not be read: {exc}') from exc
        entries = [one for one in staging.iterdir()]
        top = entries[0] if len(entries) == 1 and entries[0].is_dir() else staging
        top.rename(self.root)

    def _inside(self, relative: str) -> Path:
        path = PurePosixPath(relative)
        if path.is_absolute() or '..' in path.parts or not path.parts:
            raise HostError(f'bad file path: {relative}', 400)
        return self.root.joinpath(*path.parts)

    def _keep(self, info: tarfile.TarInfo) -> tarfile.TarInfo | None:
        if self.SKIPPED.intersection(PurePosixPath(info.name).parts):
            return None
        return info

    @staticmethod
    def _check_url(url: str) -> None:
        parsed = urlparse(url)
        if parsed.scheme != 'https' or (parsed.hostname or '').lower() not in config.source_hosts:
            raise HostError('source must be an https link to an allowed host', 400)
