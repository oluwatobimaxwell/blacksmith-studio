# The launcher: the one container allowed to talk to the Docker API.
#
# It exists so that nothing else has to. Mounting the socket into the
# Celery worker makes every code path in a large Django application
# root-equivalent on the host; mounting it here makes one small
# service, with one shape of request, the whole exposure.
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# At its path in `backend/`, which its imports name.
COPY server/ ./services/launcher/server/

# Runs as root because the Docker socket is root-owned, and this is
# the container whose entire job is to hold it. Nothing else here
# reads untrusted input except one JSON body, parsed and validated
# before anything reaches the daemon.
EXPOSE 8770
CMD ["python", "-m", "services.launcher.server"]
