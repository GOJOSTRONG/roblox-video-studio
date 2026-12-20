---
name: video-cloud-workspace
description: >-
  Runbook for connecting to the remote video-cloud workspace via video-cloud.conf,
  launching Antigravity CLI on /workspace, syncing raw-videos/style-reference/skills,
  pulling exports, and troubleshooting Codex SSH tunnel issues. Use when working with
  the remote video-cloud machine or SSH setup.
---

# Video Cloud Workspace (`video-cloud.conf`)

## Important Codex CLI Distinction

- **Local folders (`raw-videos/`, `style-reference/`, `export/`) and the video engines (HyperFrames, FFmpeg, Whisper, Edge TTS) do NOT require Codex CLI.**
- **Only opening the `video-cloud.conf` SSH tunnel requires Codex CLI**, because `video-cloud.conf` routes SSH through:
  ```text
  ProxyCommand codex tcp-tunnel --environment-id <your-environment-id> --port %p
  ```

## Connecting from a Machine with Codex CLI Installed & Signed In

1. Sign in to Codex CLI:
   - Desktop / Laptop: `codex login`
   - Headless / Termux: `codex login --device-auth`
   *(Note for Termux: `pkg upgrade` is required before `pkg install codex` because Termux's `codex` links against OpenSSL 4 `libssl.so.4`.)*
2. From `~/video-studio` (or any folder containing `video-cloud.conf`), connect:
   ```bash
   ssh -F ./video-cloud.conf video-cloud
   ```
   Verify the ED25519 host key fingerprint matches the value in your `video-cloud.conf`.
3. Once connected, launch Antigravity CLI on the cloud machine:
   ```bash
   cd /workspace
   ./agy login --no-browser
   ./agy
   ```

## Syncing Folders & Skills with `/workspace`

When running on a machine with Codex CLI signed in:
```bash
./scripts/sync-to-cloud.sh workspace        # Sync skills, scripts, templates, GEMINI.md, config + create folders on /workspace
./scripts/sync-to-cloud.sh raw-videos       # Upload raw-videos/
./scripts/sync-to-cloud.sh style-reference  # Upload style-reference/
./scripts/sync-to-cloud.sh project <slug>   # Upload a specific project
./scripts/pull-exports.sh --to-downloads    # Pull /workspace/export -> ./export/ (+ /sdcard/Download/video-studio-export)
```

## Troubleshooting HTTP 403 on `codex tcp-tunnel`

If the external tunnel returns `HTTP 403`:
1. Confirm you are signed in to the exact OpenAI/ChatGPT account that owns the cloud environment (`codex login status`).
2. Confirm the cloud environment is still running/active (cloud containers expire or hibernate after idle timeouts).
3. Test verbose SSH to see whether failure happens in `ProxyCommand` vs SSH authentication:
   ```bash
   ssh -vvv -F ./video-cloud.conf video-cloud
   ```
4. If the tunnel returns 403 even with a valid owner login, re-provision the cloud environment or generate a fresh `video-cloud.conf` from your Codex cloud dashboard.
