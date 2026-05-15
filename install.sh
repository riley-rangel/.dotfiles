#!/bin/sh
set -e

REPO="riley-rangel/.dotfiles"
BIN_NAME="pendulo"
INSTALL_DIR="${HOME}/.local/bin"

os=$(uname -s | tr '[:upper:]' '[:lower:]')
arch=$(uname -m)
case "$arch" in
  x86_64) arch="amd64" ;;
  arm64|aarch64) arch="arm64" ;;
  *)
    echo "unsupported architecture: $arch" >&2
    exit 1
    ;;
esac

url="https://github.com/${REPO}/releases/latest/download/${BIN_NAME}-${os}-${arch}"

echo "downloading pendulo (${os}/${arch})..."
mkdir -p "$INSTALL_DIR"
curl -fsSL "$url" -o "${INSTALL_DIR}/${BIN_NAME}"
chmod +x "${INSTALL_DIR}/${BIN_NAME}"
echo "installed to ${INSTALL_DIR}/${BIN_NAME}"

case ":${PATH}:" in
  *":${INSTALL_DIR}:"*) ;;
  *)
    echo ""
    echo "add the following to your shell config to use pendulo:"
    echo "  export PATH=\"\$PATH:${INSTALL_DIR}\""
    ;;
esac
