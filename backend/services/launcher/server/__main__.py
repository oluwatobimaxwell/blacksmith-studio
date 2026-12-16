"""Package entrypoint — `python -m services.launcher.server`."""
from __future__ import annotations

import logging
from http.server import ThreadingHTTPServer

from services.launcher.server.config import config
from services.launcher.server.handler import LauncherHandler


def main() -> None:
    logging.basicConfig(
        level=config.log_level,
        format='%(asctime)s %(levelname)s %(message)s',
    )
    if not config.auth_token:
        # Said once, loudly, at boot. Every request refuses anyway,
        # but a service that answers its health check while refusing
        # all work is the kind of thing that gets debugged from the
        # wrong end.
        logging.error(
            'launcher: %s is not set — every request will be refused',
            config.AUTH_TOKEN_VAR,
        )
    server = ThreadingHTTPServer(('0.0.0.0', config.port), LauncherHandler)
    logging.info('launcher listening on 0.0.0.0:%d', config.port)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == '__main__':
    main()
