#!/bin/sh
# Installs Hack Club AI Studio for the current user (no root required).
set -e

SRC="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$HOME/.local/share/hackclub-ai-studio"
BIN_DIR="$HOME/.local/bin"
ICON_DIR="$HOME/.local/share/icons/hicolor/256x256/apps"
DESKTOP_DIR="$HOME/.local/share/applications"

echo "Installing Hack Club AI Studio to $APP_DIR ..."
mkdir -p "$APP_DIR" "$BIN_DIR" "$ICON_DIR" "$DESKTOP_DIR"

cp -R "$SRC/." "$APP_DIR/"
chmod +x "$APP_DIR/hackclub-ai-studio" "$APP_DIR/AppRun" 2>/dev/null || true

cat > "$BIN_DIR/hackclub-ai-studio" <<EOF
#!/bin/sh
exec "$APP_DIR/AppRun" "\$@"
EOF
chmod +x "$BIN_DIR/hackclub-ai-studio"

if [ -f "$SRC/hackclub-ai-studio.png" ]; then
  cp "$SRC/hackclub-ai-studio.png" "$ICON_DIR/hackclub-ai-studio.png"
fi

cat > "$DESKTOP_DIR/hackclub-ai-studio.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Hack Club AI Studio
GenericName=AI Chat Client
Comment=Desktop AI client for Hack Club AI
Exec=$APP_DIR/AppRun %U
Icon=$ICON_DIR/hackclub-ai-studio.png
Terminal=false
Categories=Utility;Development;
Keywords=ai;chat;hackclub;llm;
StartupWMClass=Hack Club AI Studio
EOF

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$DESKTOP_DIR" >/dev/null 2>&1 || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -f -t "$HOME/.local/share/icons/hicolor" >/dev/null 2>&1 || true

echo "Done. Launch 'Hack Club AI Studio' from your app menu,"
echo "or run: $BIN_DIR/hackclub-ai-studio"
echo "Make sure $BIN_DIR is on your PATH."
