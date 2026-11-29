Hack Club AI Studio - Linux (x64)
=================================

Portable build. No root required.

Quick start
-----------
1. Extract this archive:
     tar -xJf Hack-Club-AI-Studio-1.0.0-linux-x64.tar.xz
2. Run the app:
     cd Hack-Club-AI-Studio-1.0.0
     ./AppRun

   Or double-click "AppRun" in your file manager.

Install to your app menu
------------------------
     ./install.sh

That copies the app to ~/.local/share/hackclub-ai-studio, adds a launcher
to ~/.local/bin and registers a desktop entry.

Notes
-----
- Tested requirements: 64-bit Linux with glibc 2.28+ (Ubuntu 20.04+, Fedora,
  Debian 11+, etc.).
- Your API key and chats are stored locally under your Linux user data
  directory (~/.config/Hack Club AI Studio).
- If you see a Chromium sandbox warning, the launcher already falls back to
  --no-sandbox when a setuid chrome-sandbox is not available.
- If the app does not start, make sure the binaries are executable:
     chmod +x hackclub-ai-studio AppRun

Hack Club AI Studio is an unofficial desktop client for https://ai.hackclub.com
