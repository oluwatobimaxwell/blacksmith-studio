from __future__ import annotations

from typing import Iterable

__all__ = ['RepoDedupe']


class RepoDedupe:
    @staticmethod
    def pick_keeper(rows: Iterable[dict]) -> tuple[int, list[int]]:
        """Choose which row to keep when several projects share
        `(user, repo_full_name)`. Preference order:
          1. `setup_status == 'complete'`.
          2. Most recently updated.

        Returns `(keep_id, drop_ids)`.
        """
        ordered = sorted(
            rows,
            key=lambda r: (
                1 if r['setup_status'] == 'complete' else 0,
                r['updated_at'],
            ),
            reverse=True,
        )
        keep = ordered[0]['id']
        drop = [r['id'] for r in ordered[1:]]
        return keep, drop
