# The one way off the sandbox network. Sandboxes sit on an internal
# network with no route out; this sits on it and on the outside, and
# lets through the hosts in EGRESS_ALLOW, or with `*` any public host.
# Everything else a sandbox asks for is refused here. Squid, because it
# checks the address a name resolves to, not only how the name is spelled.
FROM alpine:3.20
RUN apk add --no-cache squid
COPY squid.conf /etc/squid/squid.conf
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 8888
ENTRYPOINT ["/entrypoint.sh"]
