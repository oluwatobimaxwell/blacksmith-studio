from __future__ import annotations


class WebFetchError(RuntimeError):
    """A URL couldn't be read — bad scheme, blocked address, oversize,
    or an upstream failure. The tool returns this as a friendly result
    the model can recover from."""
