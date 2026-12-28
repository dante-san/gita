#!/bin/bash
# What Vercel runs to build the site (see vercel.json): the site itself, then the preview pictures
# for shared verse links, which need a browser to draw them.
# If the pictures can't be made the build fails, and the site that is already live stays up.
set -euo pipefail

npm run build

# Playwright's own browser, and the system libraries it needs on Vercel's machines (Amazon Linux)
dnf install -y -q nss nspr atk at-spi2-atk at-spi2-core cups-libs libdrm libxkbcommon libXcomposite \
  libXdamage libXext libXfixes libXrandr mesa-libgbm pango cairo alsa-lib dbus-libs
npx playwright install chromium-headless-shell

npm run cards
