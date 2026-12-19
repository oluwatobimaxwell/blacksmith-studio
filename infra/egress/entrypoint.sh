#!/bin/sh
# EGRESS_ALLOW is a comma-separated list of hosts a sandbox may reach, or
# `*` for any public host. Private addresses are refused either way, in
# squid.conf.
set -eu
RULE=/etc/squid/allow.conf
# The default, kept here alone: storage, and the package registries a
# sandboxed agent installs a repository's dependencies from. The last
# three before GitHub are Maven Central and Gradle's plugin portal, for a
# Spring project; api.github.com is for `gh` in a chat session. After it,
# where toolchains come from: Gradle's distributions for its wrapper, and
# mise's sources for Java, Node, Python and Go. github.com and its download
# hosts are among them because JDKs and Python builds are GitHub releases:
# a sandbox can read public GitHub, as it holds no credential to write it.
DEFAULT_ALLOW=usc1.contabostorage.com,pypi.org,files.pythonhosted.org,registry.npmjs.org,registry.yarnpkg.com,repo.yarnpkg.com,repo.maven.apache.org,plugins.gradle.org,plugins-artifacts.gradle.org,api.github.com,services.gradle.org,downloads.gradle.org,mise.run,mise-versions.jdx.dev,mise-java.jdx.dev,github.com,objects.githubusercontent.com,release-assets.githubusercontent.com,nodejs.org,go.dev,dl.google.com
ALLOW="${EGRESS_ALLOW:-$DEFAULT_ALLOW}"
if [ -n "${EGRESS_APPS:-}" ]; then
    # The apps' proxy: no list of its own. A backend signs in with its id
    # and secret, and each host it asks for is checked against its manifest.
    : "${STUDIO_URL:?EGRESS_APPS needs STUDIO_URL}" "${APP_EGRESS_KEY:?EGRESS_APPS needs APP_EGRESS_KEY}"
    # Squid does not hand its helpers the environment: where Studio is and
    # the key go in a file only squid reads.
    printf 'STUDIO_URL=%s\nAPP_EGRESS_KEY=%s\n' "$STUDIO_URL" "$APP_EGRESS_KEY" > /etc/squid/app-check.env
    chown root:squid /etc/squid/app-check.env
    chmod 0640 /etc/squid/app-check.env
    cat > "$RULE" <<'RULES'
auth_param basic program /usr/local/bin/app-check auth
auth_param basic children 5
auth_param basic credentialsttl 5 minutes
auth_param basic realm studio-apps
external_acl_type app_host ttl=60 negative_ttl=10 children-max=5 %un %DST /usr/local/bin/app-check host
acl app_backend proxy_auth REQUIRED
acl app_host_listed external app_host
http_access deny !app_backend
http_access deny !app_host_listed
RULES
    echo 'egress: apps, each to the hosts its manifest lists'
elif [ "$ALLOW" = "*" ]; then
    : > "$RULE"
    echo 'egress: allowing any public host'
else
    # EGRESS_ALLOW_EXTRA adds to the list: a storage host of this
    # environment's own, where sessions keep their transcripts, without
    # restating the whole list. Each host matched whole.
    HOSTS=$(echo "$ALLOW,${EGRESS_ALLOW_EXTRA:-}" | tr ',' ' ')
    printf 'acl allowed dstdomain %s\nhttp_access deny !allowed\n' "$HOSTS" > "$RULE"
    echo "egress: allowing $HOSTS"
fi
# Squid writes its logs as its own user: hand it the container's output.
chown squid /proc/self/fd/1 /proc/self/fd/2
exec squid -N -f /etc/squid/squid.conf
