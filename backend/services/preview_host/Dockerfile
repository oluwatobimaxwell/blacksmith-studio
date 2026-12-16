# The preview host: the one container on the preview node that talks to
# its Docker daemon. Runs as root because the socket is root-owned.
#
# Built with `backend/` as the context, for the shared settings readers.
FROM python:3.12-slim

WORKDIR /app

COPY services/preview_host/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY utils/__init__.py utils/env.py ./utils/
COPY services/preview_host/server/ ./services/preview_host/server/

EXPOSE 8780
CMD ["python", "-m", "services.preview_host.server"]
