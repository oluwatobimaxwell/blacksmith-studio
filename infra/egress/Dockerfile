# The one way off the sandbox network. Sandboxes sit on an internal
# network with no route out; this sits on it and on the outside, and
# lets through the hosts in EGRESS_ALLOW, or with `*` any public host.
# Everything else a sandbox asks for is refused here. Squid, because it
# checks the address a name resolves to, not only how the name is spelled.
# With EGRESS_APPS it is the apps' proxy instead: each app's backend signs
# in with its secret, and reaches only the hosts its manifest lists, as
# Studio answers through app-check.
FROM alpine:3.20
RUN apk add --no-cache squid
COPY squid.conf /etc/squid/squid.conf
COPY entrypoint.sh /entrypoint.sh
COPY app-check /usr/local/bin/app-check
RUN chmod +x /entrypoint.sh /usr/local/bin/app-check
EXPOSE 8888
ENTRYPOINT ["/entrypoint.sh"]
