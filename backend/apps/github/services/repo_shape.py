"""One repository in the shape the picker reads."""

from __future__ import annotations

__all__ = ['RepoShape']


class RepoShape:
    """Both the listing and the create response go through here, so a
    new repository is indistinguishable from a listed one."""

    @staticmethod
    def from_github(raw: dict) -> dict:
        return {
            'id': str(raw['id']),
            'name': raw['name'],
            'full_name': raw['full_name'],
            'visibility': 'private' if raw.get('private') else 'public',
            'language': raw.get('language') or '',
            'pushed_at': raw.get('pushed_at') or '',
            'description': raw.get('description') or '',
        }
