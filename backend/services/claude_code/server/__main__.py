"""Package entrypoint — `python -m services.claude_code.server`."""
from __future__ import annotations

import logging
from http.server import ThreadingHTTPServer

from services.claude_code.server.config import config
from services.claude_code.server.handler import ClaudeCodeHandler


def main() -> None:
    logging.basicConfig(
        level=config.log_level,
        format='%(asctime)s %(levelname)s %(message)s',
    )
    # Above the agent's own ceiling, so a slow run is cut off by its
    # timeout (a 504 the caller understands) rather than by the socket.
    ClaudeCodeHandler.timeout = config.timeout_seconds + 60
    server = ThreadingHTTPServer(('0.0.0.0', config.port), ClaudeCodeHandler)
    logging.info('claude code listening on 0.0.0.0:%d', config.port)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == '__main__':
    main()
