/**
 * Shared YouTube Data API v3 OAuth 2.0 + Resumable Upload Helper (`yt_api.mjs`)
 * Credentials directory: ~/.gemini/config/youtube-oauth/
 *   - client_secret.json : Downloaded from Google Cloud Console (OAuth Desktop App)
 *   - token.json         : Auto-saved & auto-refreshed OAuth2 tokens (chmod 600)
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { google } from "googleapis";

export const OAUTH_DIR = path.join(os.homedir(), ".gemini", "config", "youtube-oauth");
export const CLIENT_SECRET_PATH = path.join(OAUTH_DIR, "client_secret.json");
export const TOKEN_PATH = path.join(OAUTH_DIR, "token.json");
export const REDIRECT_PORT = 8765;
export const REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/oauth2callback`;

export const YT_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/youtube.force-ssl",
];

export function ensureOAuthDir() {
  fs.mkdirSync(OAUTH_DIR, { recursive: true, mode: 0o700 });
}

/** Auto-import `client_secret*.json` from Android Downloads if not yet copied into OAUTH_DIR. */
export function findOrImportClientSecret(explicitPath = null) {
  ensureOAuthDir();
  if (explicitPath && fs.existsSync(explicitPath)) {
    fs.copyFileSync(explicitPath, CLIENT_SECRET_PATH);
    fs.chmodSync(CLIENT_SECRET_PATH, 0o600);
    return CLIENT_SECRET_PATH;
  }
  if (fs.existsSync(CLIENT_SECRET_PATH)) return CLIENT_SECRET_PATH;

  const searchDirs = [
    "/storage/emulated/0/Download",
    "/storage/emulated/0/Download/Yt shorts",
    os.homedir(),
  ];
  for (const dir of searchDirs) {
    if (!fs.existsSync(dir)) continue;
    const matches = fs
      .readdirSync(dir)
      .filter((f) => /^client_secret.*\.json$/i.test(f))
      .map((f) => path.join(dir, f))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    if (matches.length > 0) {
      fs.copyFileSync(matches[0], CLIENT_SECRET_PATH);
      fs.chmodSync(CLIENT_SECRET_PATH, 0o600);
      return CLIENT_SECRET_PATH;
    }
  }
  return null;
}

export function loadClientCredentials() {
  const p = findOrImportClientSecret();
  if (!p) {
    throw new Error(
      `Missing Google OAuth client_secret.json. Place your Google Cloud OAuth Desktop Client JSON at ${CLIENT_SECRET_PATH} (or in /storage/emulated/0/Download/) and run 'yt-login'.`,
    );
  }
  const raw = JSON.parse(fs.readFileSync(p, "utf8"));
  const cfg = raw.installed || raw.web;
  if (!cfg || !cfg.client_id || !cfg.client_secret) {
    throw new Error(`Invalid client_secret.json at ${p}: expected 'installed' or 'web' OAuth client object.`);
  }
  return cfg;
}

export function createOAuthClient() {
  const cfg = loadClientCredentials();
  const oauth2 = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, REDIRECT_URI);
  oauth2.on("tokens", (newTokens) => {
    try {
      ensureOAuthDir();
      let merged = {};
      if (fs.existsSync(TOKEN_PATH)) {
        merged = JSON.parse(fs.readFileSync(TOKEN_PATH, "utf8"));
      }
      merged = { ...merged, ...newTokens };
      fs.writeFileSync(TOKEN_PATH, JSON.stringify(merged, null, 2), { mode: 0o600 });
    } catch {
      // ignore disk write race
    }
  });
  return oauth2;
}

export function getAuthorizedClient() {
  const oauth2 = createOAuthClient();
  if (!fs.existsSync(TOKEN_PATH)) {
    throw new Error(`Not logged in to YouTube yet. Run 'yt-login' in Termux first to authorize your Google account.`);
  }
  const tokens = JSON.parse(fs.readFileSync(TOKEN_PATH, "utf8"));
  oauth2.setCredentials(tokens);
  return oauth2;
}

export async function getChannelStatus() {
  const hasSecret = Boolean(findOrImportClientSecret());
  const hasToken = fs.existsSync(TOKEN_PATH);
  if (!hasSecret || !hasToken) {
    return {
      logged_in: false,
      has_client_secret: hasSecret,
      has_token: hasToken,
      client_secret_path: CLIENT_SECRET_PATH,
      next_step: !hasSecret
        ? "Download OAuth Desktop Client JSON from Google Cloud Console into /storage/emulated/0/Download/ (or ~/.gemini/config/youtube-oauth/client_secret.json), then run 'yt-login'."
        : "Run 'yt-login' in Termux to sign in with Google.",
    };
  }
  const auth = getAuthorizedClient();
  const youtube = google.youtube({ version: "v3", auth });
  const res = await youtube.channels.list({ part: ["snippet", "statistics"], mine: true });
  const ch = res.data.items?.[0];
  return {
    logged_in: true,
    channel_id: ch?.id || null,
    channel_title: ch?.snippet?.title || null,
    custom_url: ch?.snippet?.customUrl || null,
    subscribers: ch?.statistics?.subscriberCount || null,
    video_count: ch?.statistics?.videoCount || null,
    token_path: TOKEN_PATH,
  };
}

export async function uploadVideoToYouTube(opts, onProgress = null) {
  const {
    filePath,
    title,
    description = "",
    tags = [],
    categoryId = "24", // 24 = Entertainment (20 = Gaming, 1 = Film & Animation)
    privacyStatus = "private",
    madeForKids = false,
    containsSyntheticMedia = false,
    publishAt = null,
    thumbnailPath = null,
    captionsPath = null,
    captionsLang = "en",
  } = opts;

  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error(`Video file not found: ${filePath}`);
  }
  const fileSize = fs.statSync(filePath).size;
  const auth = getAuthorizedClient();
  const youtube = google.youtube({ version: "v3", auth });

  const statusObj = {
    privacyStatus: publishAt ? "private" : privacyStatus,
    selfDeclaredMadeForKids: Boolean(madeForKids),
    containsSyntheticMedia: Boolean(containsSyntheticMedia),
  };
  if (publishAt) statusObj.publishAt = publishAt;

  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => String(t).replace(/^#/, "").trim()).filter(Boolean)
    : String(tags || "")
        .split(",")
        .map((t) => t.replace(/^#/, "").trim())
        .filter(Boolean);

  const res = await youtube.videos.insert(
    {
      part: ["snippet", "status"],
      notifySubscribers: true,
      requestBody: {
        snippet: {
          title: String(title).slice(0, 100),
          description: String(description).slice(0, 5000),
          tags: cleanTags,
          categoryId: String(categoryId),
        },
        status: statusObj,
      },
      media: {
        body: fs.createReadStream(filePath),
      },
    },
    {
      onUploadProgress: (evt) => {
        if (onProgress && fileSize > 0) {
          onProgress(evt.bytesRead, fileSize);
        }
      },
    },
  );

  const videoId = res.data.id;
  const result = {
    status: "uploaded",
    video_id: videoId,
    url: `https://youtu.be/${videoId}`,
    studio_url: `https://studio.youtube.com/video/${videoId}/edit`,
    title: res.data.snippet?.title,
    privacy_status: res.data.status?.privacyStatus,
    contains_synthetic_media: statusObj.containsSyntheticMedia,
    size_bytes: fileSize,
    thumbnail_uploaded: false,
    captions_uploaded: false,
    warnings: [],
  };

  if (thumbnailPath && fs.existsSync(thumbnailPath)) {
    try {
      await youtube.thumbnails.set({
        videoId,
        media: { body: fs.createReadStream(thumbnailPath) },
      });
      result.thumbnail_uploaded = true;
    } catch (e) {
      result.warnings.push(`Thumbnail upload skipped: ${e.message}`);
    }
  }

  if (captionsPath && fs.existsSync(captionsPath)) {
    try {
      await youtube.captions.insert({
        part: ["snippet"],
        requestBody: {
          snippet: {
            videoId,
            language: captionsLang,
            name: "English",
            isDraft: false,
          },
        },
        media: { body: fs.createReadStream(captionsPath) },
      });
      result.captions_uploaded = true;
    } catch (e) {
      result.warnings.push(`Captions upload skipped: ${e.message}`);
    }
  }

  return result;
}

export async function listMyRecentVideos(limit = 10) {
  const auth = getAuthorizedClient();
  const youtube = google.youtube({ version: "v3", auth });
  const chRes = await youtube.channels.list({ part: ["contentDetails"], mine: true });
  const uploadsId = chRes.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsId) return [];
  const plRes = await youtube.playlistItems.list({
    part: ["snippet", "status"],
    playlistId: uploadsId,
    maxResults: Math.max(1, Math.min(25, Number(limit || 10))),
  });
  return (plRes.data.items || []).map((it) => ({
    video_id: it.snippet?.resourceId?.videoId,
    title: it.snippet?.title,
    published_at: it.snippet?.publishedAt,
    privacy_status: it.status?.privacyStatus,
    url: it.snippet?.resourceId?.videoId ? `https://youtu.be/${it.snippet.resourceId.videoId}` : null,
  }));
}
