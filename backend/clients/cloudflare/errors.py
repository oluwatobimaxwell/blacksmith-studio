"""Cloudflare said no, or could not be reached."""

from __future__ import annotations

__all__ = ['CloudflareError']


class CloudflareError(Exception):
    pass
