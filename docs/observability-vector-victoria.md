# Durable logs and metrics: Vector, VictoriaLogs, VictoriaMetrics

**Status:** planned, not built.

## Why

- **Runtime logs are not kept.** The runner follows a deploy's logs only while someone reads them. The backend holds the newest 2,000 lines in Redis for 15 minutes. Yesterday's crash, or an error between visits, cannot be read.
- **Server readings are thin.** `MachineSample` stores one CPU, memory and disk reading a minute per server, for 7 days. There is nothing per container, and the charts stop at 7 days. That gap is why the Overview's delivery and performance groups could not share a 30-day filter.
- **Keep our own runner.** We stay in charge of deploying, the router, secrets and the connection out from the server. Collecting, storing and querying logs and metrics come from packages instead.

## Decisions

- **On each server: Vector, beside the runner.** The runner starts it and keeps it running, like the router (`edge_router.py`). One container, configured by the runner:
  - **Sources:** `docker_logs` for the project containers only, picked by the runner's project labels; `host_metrics` for CPU, memory, disk and network; a Prometheus scrape of cAdvisor for each container's CPU and memory.
  - **Transforms:** mask the environment's secret values before anything leaves the server, as the runner does now. Add labels from the container's Compose project and service.
  - **Sinks:** logs as JSON lines to VictoriaLogs; metrics by Prometheus remote write to VictoriaMetrics. Both go through our ingest gateway, never straight to storage.
- **cAdvisor:** a second small container on each server, for per-container metrics. node_exporter is not needed, because Vector's `host_metrics` covers it.
- **Storage, on our side:** single-node **VictoriaLogs** and **VictoriaMetrics**, each with a volume. In production they run on the Dokploy node; in dev, in `docker-compose`. Self-hosted Blacksmith Studio ships them in its own Compose file.
  - **Retention:** logs 14 days, metrics 90 days. One flag each, the same on every plan for now.
- **Ingest gateway:** a small service in front of both stores. It is the only way in from customer servers.
  - **Who it trusts:** each server gets an ingest token, `machine_id.HMAC(machine_id)`. The gateway checks it without touching the database.
  - **Labels it sets:** it sets `machine_id` and `organization_id` itself, overwriting anything the server sent. So a server can only ever write as itself.
  - **Shutting a server out:** a removed server's token stops working, through a deny list kept in Redis.
- **Reading goes through the backend only.** The browser and the AI teammates never query the stores. Two backend services:
  - `LogsStore`: LogsQL over HTTP.
  - `MetricsStore`: PromQL over HTTP.

  Each scopes every query to the machines and Compose projects the asking project may see. That reuses the same rules as `Infrastructures.allowed` and a deploy's name.
- **Live tail stays as it is at first.** The Logs page keeps today's Redis path for what is printing now, and reads history from the store. Moving live tail to VictoriaLogs' tail endpoint is a later step, once the store has proved itself.

## Phases

1. **Storage and gateway.** VictoriaLogs, VictoriaMetrics and the gateway in dev and production Compose, with retention flags, volumes and backups of the metrics volume. The backend issues ingest tokens.
2. **Runner 12.** It starts Vector and cAdvisor and writes Vector's config: sources, secret masking, labels and the gateway address with its token. The config is rewritten when a deploy's secrets change. Bump the runner version, and refuse deploys only on servers too old to send.
3. **Backend reads.**
   - `LogsStore` and `MetricsStore`.
   - Endpoints for a deploy's or environment's logs over a time range, with service, level and text filters, paged by time.
   - Range queries for host and per-container metrics.
4. **Pages.**
   - **Logs:** a time range picker, history scrolling back, and server-side search and level filters. The live tail stays.
   - **Overview:** server charts read from VictoriaMetrics, with 24 hours, 7 days and 30 days now possible, and the delivery and performance groups sharing one filter. A per-service CPU and memory chart.
5. **Agents.** `runtime_logs` and `deploy_log` take `since` and `until`, read the store, and answer without waiting.
6. **Remove what this replaces:**
   - `MachineSample` and its pruning task, once the charts read VictoriaMetrics.
   - The Redis tail, if live tail moves.

## Boundaries

- **Only our project containers are collected,** never other containers on a shared server, picked by our labels.
- **Secrets are masked on the server,** before Vector sends anything. The gateway and the stores never see a secret value.
- **Build logs stay on `Deployment.log`.** They are small, belong to the deploy and are already durable.
- **No alerting in this plan.** VictoriaMetrics' vmalert can come later, on top of the same metrics.

## To decide

- **Sizing.** How much disk to give each store, from a week of real ingest on staging.
- **Retention by plan.** Whether larger plans keep logs longer.
- **The gateway's language.** A small Go service is the light choice to run. Python with aiohttp would match the rest of the backend.
