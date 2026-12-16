"""`PinnedAdapter` — a `requests` adapter that dials one checked address and still speaks TLS for the URL's name."""

from __future__ import annotations

from requests.adapters import HTTPAdapter

__all__ = ['PinnedAdapter']


class PinnedAdapter(HTTPAdapter):
    """Connect to one verified address, and still speak TLS for the
    name the URL gave.

    The hostname stays the hostname everywhere it matters — SNI, the
    certificate check here, and the `Host` header `_fetch` sends — so this is not a
    downgrade of anything. Only the address the socket dials is fixed,
    which is precisely the part an attacker's DNS would otherwise get
    to change between our check and our request.
    """

    def __init__(self, ip: str, **kwargs) -> None:
        self._ip = ip
        super().__init__(**kwargs)

    def build_connection_pool_key_attributes(
        self, request, verify, cert=None,
    ):
        host_params, pool_kwargs = super(
        ).build_connection_pool_key_attributes(request, verify, cert)
        hostname = host_params['host']
        return (
            {**host_params, 'host': self._ip},
            {
                **pool_kwargs,
                # Without these the certificate would be checked
                # against the IP we dialled and every probe would fail
                # — which is the trap that makes people reach for
                # `verify=False` and give up the whole guarantee.
                'server_hostname': hostname,
                'assert_hostname': hostname,
            },
        )
