# Clean Linux desktop (X11) for the pi-web-desktop clean-machine capture.
#
# No pi-web is installed in the image: run.sh/session.sh/flow.sh start from a
# fresh desktop user, install the mounted deb, and record the launcher flow.
# Base is Ubuntu 24.04 because the desktop shell binary needs glibc >= 2.39.
FROM ubuntu:24.04

ARG APT_MIRROR=
ARG NPM_REGISTRY=https://registry.npmjs.org

# Node 22 + npm copied from the official image; symlinks are recreated below.
COPY --from=node:26-bookworm /usr/local/bin/node /usr/local/bin/node
COPY --from=node:26-bookworm /usr/local/lib/node_modules /usr/local/lib/node_modules

RUN set -eu; \
    if [ -n "${APT_MIRROR}" ]; then \
      sed -i "s|http://archive.ubuntu.com/ubuntu/|http://${APT_MIRROR}/ubuntu/|g; s|http://security.ubuntu.com/ubuntu/|http://${APT_MIRROR}/ubuntu/|g" /etc/apt/sources.list.d/ubuntu.sources; \
    fi; \
    apt-get update; \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      ca-certificates curl git sudo procps net-tools iproute2 lsof openssh-client \
      xvfb openbox xdotool wmctrl x11-utils xfce4-terminal xfce4-panel dbus dbus-x11 weston wayland-utils \
      ffmpeg fonts-noto-cjk fonts-dejavu-core python3 \
      libwebkit2gtk-4.1-0 libgtk-3-0t64 libgl1 libgl1-mesa-dri glib-networking; \
    rm -rf /var/lib/apt/lists/*; \
    useradd -m -s /bin/bash -u 1001 desk; \
    echo "desk ALL=(ALL) NOPASSWD: ALL" > /etc/sudoers.d/desk; \
    ln -s node /usr/local/bin/nodejs; \
    ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm; \
    ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx; \
    ln -s ../lib/node_modules/corepack/dist/corepack.js /usr/local/bin/corepack; \
    npm install -g --no-audit --no-fund --registry "${NPM_REGISTRY}" bun; \
    ln -sf /usr/local/lib/node_modules/bun/bin/bun /usr/local/bin/bun; \
    node --version; npm --version; bun --version; ffmpeg -version | head -1

ENV NPM_CONFIG_REGISTRY=${NPM_REGISTRY} \
    WEBKIT_DISABLE_COMPOSITING_MODE=1 \
    WEBKIT_DISABLE_DMABUF_RENDERER=1 \
    LIBGL_ALWAYS_SOFTWARE=1 \
    GDK_BACKEND=x11 \
    LANG=C.UTF-8

WORKDIR /home/desk
