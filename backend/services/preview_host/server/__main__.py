from __future__ import annotations

import logging
from http.server import ThreadingHTTPServer

from services.preview_host.server.api import PreviewHostHandler
from services.preview_host.server.config import config
from services.preview_host.server.edge import EdgeKeeper


def main() -> None:
    logging.basicConfig(level=config.log_level, format='%(asctime)s %(levelname)s %(message)s')
    if not config.auth_token:
        logging.error('preview host: PREVIEW_HOST_TOKEN is not set; every API request will be refused')
    if not config.domain:
        logging.error('preview host: PREVIEW_DOMAIN is not set; no hostname will be accepted')
    EdgeKeeper(PreviewHostHandler.docker).start()
    server = ThreadingHTTPServer(('0.0.0.0', config.port), PreviewHostHandler)
    server.daemon_threads = True
    logging.info('preview host listening on 0.0.0.0:%d', config.port)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == '__main__':
    main()
