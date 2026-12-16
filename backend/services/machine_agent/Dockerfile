FROM python:3.13-slim
WORKDIR /srv
# Docker's own command line and its Compose and Buildx plugins, for deploys; Docker itself is the server's.
COPY --from=docker:28-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker:28-cli /usr/local/libexec/docker/cli-plugins /usr/local/libexec/docker/cli-plugins
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
# At its path in `backend/`, which its imports name.
COPY agent/ ./services/machine_agent/agent/
# What a runner already on a server starts a newer one by.
RUN ln -s services/machine_agent/agent agent
# Our Traefik plugin, put in the router when it starts.
COPY router_plugin/ ./services/machine_agent/router_plugin/
CMD ["python", "-m", "services.machine_agent.agent"]
