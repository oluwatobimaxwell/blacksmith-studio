"""`OsvMirror` — the OSV vulnerability databases, kept in our bucket for scans to read."""

from __future__ import annotations

import logging
import shutil
import tempfile

import requests
from django.core.files import File
from django.core.files.storage import default_storage

from apps.security.services.lockfile_ecosystems import ECOSYSTEMS

__all__ = ['OsvMirror']

logger = logging.getLogger(__name__)

SOURCE = 'https://osv-vulnerabilities.storage.googleapis.com/{ecosystem}/all.zip'
KEY = 'security/osv/{ecosystem}/all.zip'
#: How long a scan has to fetch one, from when it is signed.
READ_SECONDS = 30 * 60


class OsvMirror:
    """Copied nightly from OSV's own bucket, so a scan reads our copy over the one host the sandbox may reach, and
    tells nobody which packages a project uses. A copy that could not be refreshed is kept: a day-old database still
    finds yesterday's vulnerabilities."""

    def refresh(self) -> list[str]:
        """The ecosystems refreshed."""
        refreshed = []
        for ecosystem in ECOSYSTEMS:
            try:
                self._copy(ecosystem)
                refreshed.append(ecosystem)
            except (requests.RequestException, OSError):
                logger.warning('security: could not refresh the OSV database for %s', ecosystem, exc_info=True)
        return refreshed

    def read_urls(self, ecosystems: list[str]) -> dict[str, str]:
        """A signed address for each ecosystem's database the mirror has."""
        client = default_storage.connection.meta.client
        urls = {}
        for ecosystem in ecosystems:
            key = KEY.format(ecosystem=ecosystem)
            if default_storage.exists(key):
                urls[ecosystem] = client.generate_presigned_url(
                    'get_object', Params={'Bucket': default_storage.bucket_name, 'Key': key}, ExpiresIn=READ_SECONDS,
                )
        return urls

    @staticmethod
    def _copy(ecosystem: str) -> None:
        with requests.get(SOURCE.format(ecosystem=ecosystem), stream=True, timeout=(10, 300)) as response:
            response.raise_for_status()
            with tempfile.TemporaryFile() as spool:
                shutil.copyfileobj(response.raw, spool)
                spool.seek(0)
                key = KEY.format(ecosystem=ecosystem)
                if default_storage.exists(key):
                    default_storage.delete(key)
                default_storage.save(key, File(spool))
