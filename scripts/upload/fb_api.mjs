/**
 * Official Meta Graph API v22.0 Facebook + Instagram Reels Uploader Client (`fb_api.mjs`)
 * Zero external runtime dependencies — uses native Node.js 24 fetch, FormData, Blob, fs.
 *
 * Supports:
 *   - Unified Meta Login: OAuth 2.0 browser login OR Graph API Explorer token import
 *     (auto-upgrades User tokens into NEVER-EXPIRING Page tokens + auto-discovers linked Instagram Business/Creator accounts!)
 *   - Facebook Smart Auto-Routing:
 *       * <= 90s (or mode="reel"):  3-Phase Facebook Reels API (`/{page_id}/video_reels`)
 *       * >  90s (or mode="video"): 3-Phase Chunked Resumable Page Video API (`/{page_id}/videos`)
 *       * SRT Captions (`/{video_id}/captions` as `captions.<locale>.srt`) + Creator Comments (`/{video_id}/comments`)
 *   - Instagram Reels Direct Local File Upload (up to 15 min / 300 MB!):
 *       * Zero-reencode `ffmpeg -c copy -movflags +faststart` prep
 *       * Phase 1: `POST /{ig_user_id}/media` (`media_type=REELS`, `upload_type=resumable`)
 *       * Phase 2: Binary stream to `rupload.facebook.com/ig-api-upload/...`
 *       * Phase 3: Poll container `status_code=FINISHED`
 *       * Phase 4: `POST /{ig_user_id}/media_publish` + permalink + optional creator comment (`/{media_id}/comments`)
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const OAUTH_DIR = path.join(os.homedir(), ".gemini", "config", "facebook-oauth");
export const APP_CONFIG_PATH = path.join(OAUTH_DIR, "app_config.json");
export const TOKEN_PATH = path.join(OAUTH_DIR, "token.json");
export const GRAPH_VERSION = process.env.FB_GRAPH_VERSION || "v22.0";
export const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;
export const REDIRECT_PORT = 8787;
export const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/fb-callback`;
export const FB_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "pages_manage_engagement",
  "instagram_basic",
  "instagram_content_publish",
  "instagram_manage_comments",
];

export function ensureOAuthDir() {
  fs.mkdirSync(OAUTH_DIR, { recursive: true, mode: 0o700 });
}

export function loadAppConfig() {
  if (!fs.existsSync(APP_CONFIG_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(APP_CONFIG_PATH, "utf8"));
  } catch {
    return null;
  }
}

export function saveAppConfig(appId, appSecret) {
  ensureOAuthDir();
  const cfg = {
    app_id: String(appId).trim(),
    app_secret: String(appSecret).trim(),
    graph_version: GRAPH_VERSION,
    updated_at: new Date().toISOString(),
  };
  fs.writeFileSync(APP_CONFIG_PATH, JSON.stringify(cfg, null, 2), { mode: 0o600 });
  return cfg;
}

export function loadTokenData() {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(TOKEN_PATH, "utf8"));
  } catch {
    return null;
  }
}

export function saveTokenData(data) {
  ensureOAuthDir();
  const payload = { ...data, updated_at: new Date().toISOString() };
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
  return payload;
}

async function graphJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Meta Graph HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  if (!res.ok || json.error) {
    const e = json.error || {};
    const msg = e.message || text.slice(0, 300);
    const code = e.code ? ` (code ${e.code}${e.error_subcode ? `/${e.error_subcode}` : ""})` : "";
    throw new Error(`Meta Graph API error${code}: ${msg}`);
  }
  return json;
}

export function buildOAuthUrl(appId, state = "fb_login_termux") {
  const u = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
  u.searchParams.set("client_id", appId);
  u.searchParams.set("redirect_uri", REDIRECT_URI);
  u.searchParams.set("scope", FB_SCOPES.join(","));
  u.searchParams.set("response_type", "code");
  u.searchParams.set("state", state);
  return u.toString();
}

export async function exchangeCodeForShortToken(appId, appSecret, code) {
  const u = new URL(`${GRAPH_BASE}/oauth/access_token`);
  u.searchParams.set("client_id", appId);
  u.searchParams.set("redirect_uri", REDIRECT_URI);
  u.searchParams.set("client_secret", appSecret);
  u.searchParams.set("code", code);
  return graphJson(u.toString());
}

export async function exchangeForLongLivedUserToken(appId, appSecret, shortToken) {
  const u = new URL(`${GRAPH_BASE}/oauth/access_token`);
  u.searchParams.set("grant_type", "fb_exchange_token");
  u.searchParams.set("client_id", appId);
  u.searchParams.set("client_secret", appSecret);
  u.searchParams.set("fb_exchange_token", shortToken);
  return graphJson(u.toString());
}

async function probeLinkedInstagram(pageId, accessToken) {
  try {
    const res = await graphJson(
      `${GRAPH_BASE}/${pageId}?fields=instagram_business_account{id,username,name,followers_count,media_count}&access_token=${encodeURIComponent(accessToken)}`,
    );
    const ig = res.instagram_business_account;
    if (ig?.id) {
      return {
        ig_user_id: ig.id,
        ig_username: ig.username || null,
        ig_name: ig.name || null,
        ig_followers: ig.followers_count ?? null,
      };
    }
  } catch {
    // Missing instagram_basic or no linked IG Business/Creator account yet
  }
  return null;
}

/**
 * Accepts either a User Access Token or a direct Page Access Token.
 * - Auto-upgrades User token to 60-day long-lived token if App ID + Secret are saved,
 *   so `/me/accounts` returns NEVER-EXPIRING Page Access Tokens!
 * - Auto-discovers linked Instagram Business/Creator accounts for every Page!
 */
export async function connectWithToken(rawToken, opts = {}) {
  let token = String(rawToken).trim();
  const cfg = (opts.appId && opts.appSecret)
    ? saveAppConfig(opts.appId, opts.appSecret)
    : loadAppConfig();

  const me = await graphJson(
    `${GRAPH_BASE}/me?fields=id,name&access_token=${encodeURIComponent(token)}`,
  );

  let pageCategory = null;
  try {
    const pgCheck = await graphJson(
      `${GRAPH_BASE}/me?fields=id,name,category&access_token=${encodeURIComponent(token)}`,
    );
    if (pgCheck.category) pageCategory = pgCheck.category;
  } catch {
    // Expected on User nodes (code 100: nonexisting field category)
  }

  if (pageCategory) {
    const ig = await probeLinkedInstagram(me.id, token);
    const pages = [{
      id: me.id,
      name: me.name,
      category: pageCategory,
      access_token: token,
      ...(ig || {}),
    }];
    return saveTokenData({
      token_type: "direct_page_token",
      page_id: me.id,
      page_name: me.name,
      page_access_token: token,
      ig_user_id: ig?.ig_user_id || null,
      ig_username: ig?.ig_username || null,
      pages,
    });
  }

  let tokenNote = "short_lived_user_token";
  if (cfg?.app_id && cfg?.app_secret) {
    try {
      const upgraded = await exchangeForLongLivedUserToken(cfg.app_id, cfg.app_secret, token);
      if (upgraded.access_token) {
        token = upgraded.access_token;
        tokenNote = "long_lived_user_token_never_expiring_pages";
      }
    } catch {
      // Proceed if already long-lived or different app
    }
  }

  const acc = await graphJson(
    `${GRAPH_BASE}/me/accounts?fields=id,name,category,access_token,tasks,instagram_business_account{id,username,name}&limit=50&access_token=${encodeURIComponent(token)}`,
  );
  const pages = [];
  for (const p of (acc.data || [])) {
    let ig = p.instagram_business_account?.id
      ? {
          ig_user_id: p.instagram_business_account.id,
          ig_username: p.instagram_business_account.username || null,
          ig_name: p.instagram_business_account.name || null,
        }
      : await probeLinkedInstagram(p.id, p.access_token);
    pages.push({
      id: p.id,
      name: p.name,
      category: p.category || "",
      access_token: p.access_token,
      tasks: p.tasks || [],
      ig_user_id: ig?.ig_user_id || null,
      ig_username: ig?.ig_username || null,
    });
  }

  if (!pages.length) {
    throw new Error(
      `Signed in as Facebook user "${me.name}", but /me/accounts returned 0 Facebook Pages. ` +
      "Make sure you created a Facebook Page and granted 'pages_show_list' + 'pages_manage_posts'.",
    );
  }

  const chosen = opts.pageId
    ? (pages.find((p) => p.id === String(opts.pageId)) || pages[0])
    : pages[0];

  return saveTokenData({
    token_type: tokenNote,
    user_id: me.id,
    user_name: me.name,
    user_access_token: token,
    page_id: chosen.id,
    page_name: chosen.name,
    page_access_token: chosen.access_token,
    ig_user_id: chosen.ig_user_id || null,
    ig_username: chosen.ig_username || null,
    pages,
  });
}

export function selectActivePage(pageIdOrName) {
  const data = loadTokenData();
  if (!data || !data.pages?.length) {
    throw new Error("Not logged in to Facebook/Instagram. Run `fb-login` first.");
  }
  const q = String(pageIdOrName).toLowerCase();
  const hit = data.pages.find((p) => p.id === pageIdOrName || p.name.toLowerCase().includes(q));
  if (!hit) {
    throw new Error(`Page "${pageIdOrName}" not found. Available: ${data.pages.map((p) => `${p.name} (${p.id})`).join(", ")}`);
  }
  return saveTokenData({
    ...data,
    page_id: hit.id,
    page_name: hit.name,
    page_access_token: hit.access_token,
    ig_user_id: hit.ig_user_id || null,
    ig_username: hit.ig_username || null,
  });
}

export async function getPageStatus() {
  const data = loadTokenData();
  if (!data?.page_access_token || !data?.page_id) {
    return {
      logged_in: false,
      app_configured: Boolean(loadAppConfig()?.app_id),
      hint: "Run `fb-login --token <YOUR_TOKEN>` or `fb-login --app-id <ID> --app-secret <SECRET>`.",
    };
  }
  let grantedPerms = [];
  if (data.user_access_token) {
    try {
      const p = await graphJson(
        `${GRAPH_BASE}/me/permissions?access_token=${encodeURIComponent(data.user_access_token)}`,
      );
      grantedPerms = (p.data || []).filter((x) => x.status === "granted").map((x) => x.permission);
    } catch {
      // ignore if user token unavailable
    }
  }
  try {
    const info = await graphJson(
      `${GRAPH_BASE}/${data.page_id}?fields=id,name,category,followers_count,fan_count,link&access_token=${encodeURIComponent(data.page_access_token)}`,
    );
    const igLive = await probeLinkedInstagram(data.page_id, data.page_access_token);
    const liveIgId = igLive?.ig_user_id || null;
    const liveIgUser = igLive?.ig_username || null;
    if (liveIgId !== (data.ig_user_id || null) || liveIgUser !== (data.ig_username || null)) {
      saveTokenData({
        ...data,
        ig_user_id: liveIgId,
        ig_username: liveIgUser,
        pages: (data.pages || []).map((p) => (p.id === data.page_id ? { ...p, ig_user_id: liveIgId, ig_username: liveIgUser } : p)),
      });
    }
    const missingFb = ["pages_manage_posts", "pages_read_engagement"].filter(
      (req) => grantedPerms.length > 0 && !grantedPerms.includes(req),
    );
    const missingIg = ["instagram_basic", "instagram_content_publish"].filter(
      (req) => grantedPerms.length > 0 && !grantedPerms.includes(req),
    );
    return {
      logged_in: true,
      page_id: info.id,
      page_name: info.name,
      category: info.category || null,
      followers: info.followers_count ?? info.fan_count ?? null,
      link: info.link || `https://www.facebook.com/${info.id}`,
      instagram_connected: Boolean(liveIgId),
      ig_user_id: liveIgId,
      ig_username: liveIgUser,
      ig_followers: igLive?.ig_followers ?? null,
      token_type: data.token_type || "unknown",
      granted_permissions: grantedPerms,
      missing_fb_permissions: missingFb,
      missing_ig_permissions: missingIg,
      available_pages: (data.pages || []).map((p) => ({
        id: p.id, name: p.name, ig_username: p.ig_username || null,
      })),
    };
  } catch (err) {
    const missingFb = ["pages_manage_posts", "pages_read_engagement"].filter(
      (req) => !grantedPerms.includes(req),
    );
    const missingIg = ["instagram_basic", "instagram_content_publish"].filter(
      (req) => !grantedPerms.includes(req),
    );
    return {
      logged_in: false,
      page_id: data.page_id,
      page_name: data.page_name,
      instagram_connected: Boolean(data.ig_user_id),
      ig_user_id: data.ig_user_id || null,
      ig_username: data.ig_username || null,
      granted_permissions: grantedPerms,
      missing_fb_permissions: missingFb,
      missing_ig_permissions: missingIg,
      error: err.message,
      hint: missingFb.length
        ? `Add ${[...missingFb, ...missingIg].join(", ")} in Graph API Explorer and re-run \`fb-login --token <NEW_TOKEN>\`.`
        : "Page token expired or revoked. Re-run `fb-login`.",
    };
  }
}

export async function probeVideoMeta(filePath) {
  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v", "error",
      "-show_entries", "format=duration:stream=width,height",
      "-of", "json",
      filePath,
    ]);
    const j = JSON.parse(stdout);
    const vStream = (j.streams || []).find((s) => s.width && s.height) || {};
    return {
      durationSec: Number(j.format?.duration || 0),
      width: Number(vStream.width || 0),
      height: Number(vStream.height || 0),
    };
  } catch {
    return { durationSec: 0, width: 0, height: 0 };
  }
}

function resolvePageAuth(overridePageId = null) {
  const data = loadTokenData();
  if (!data?.page_access_token) {
    throw new Error("Not logged in to Facebook/Instagram. Run `fb-login` first.");
  }
  if (overridePageId) {
    const hit = (data.pages || []).find((p) => p.id === String(overridePageId));
    if (hit) {
      return {
        pageId: hit.id,
        pageName: hit.name,
        accessToken: hit.access_token,
        userToken: data.user_access_token || hit.access_token,
        igUserId: hit.ig_user_id || null,
        igUsername: hit.ig_username || null,
      };
    }
  }
  return {
    pageId: data.page_id,
    pageName: data.page_name,
    accessToken: data.page_access_token,
    userToken: data.user_access_token || data.page_access_token,
    igUserId: data.ig_user_id || null,
    igUsername: data.ig_username || null,
  };
}

// =============================================================================
// FACEBOOK REELS (<= 90s) & RESUMABLE PAGE VIDEO (> 90s) UPLOADERS
// =============================================================================

async function uploadAsReel({ filePath, fileSize, pageId, accessToken, title, description, privacy, publishAt, onProgress }) {
  const startForm = new FormData();
  startForm.set("upload_phase", "start");
  startForm.set("access_token", accessToken);
  const startRes = await graphJson(`${GRAPH_BASE}/${pageId}/video_reels`, { method: "POST", body: startForm });
  const { video_id: videoId, upload_url: uploadUrl } = startRes;
  if (!videoId || !uploadUrl) throw new Error(`Unexpected Reels start response: ${JSON.stringify(startRes)}`);
  if (onProgress) onProgress(0, fileSize, "fb-reel:start");

  const buf = fs.readFileSync(filePath);
  const upRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `OAuth ${accessToken}`,
      offset: "0",
      file_size: String(fileSize),
      "Content-Type": "application/octet-stream",
    },
    body: buf,
  });
  const upText = await upRes.text();
  let upJson;
  try { upJson = JSON.parse(upText); } catch { upJson = { raw: upText }; }
  if (!upRes.ok || upJson.error || upJson.success === false) {
    throw new Error(`Meta Reels binary upload failed (HTTP ${upRes.status}): ${upText.slice(0, 300)}`);
  }
  if (onProgress) onProgress(fileSize, fileSize, "fb-reel:uploaded");

  const finishForm = new FormData();
  finishForm.set("access_token", accessToken);
  finishForm.set("upload_phase", "finish");
  finishForm.set("video_id", videoId);

  const combinedDesc = title && description
    ? (description.includes(title) ? description : `${title}\n\n${description}`)
    : (description || title || "");
  if (combinedDesc) finishForm.set("description", combinedDesc);
  if (title) finishForm.set("title", title);

  let videoState = "PUBLISHED";
  if (publishAt) {
    videoState = "SCHEDULED";
    finishForm.set("scheduled_publish_time", String(Math.floor(new Date(publishAt).getTime() / 1000)));
  } else if (privacy === "draft") {
    videoState = "DRAFT";
  }
  finishForm.set("video_state", videoState);

  const finRes = await graphJson(`${GRAPH_BASE}/${pageId}/video_reels`, { method: "POST", body: finishForm });
  return {
    upload_mode: "reel",
    video_id: videoId,
    video_state: videoState,
    url: `https://www.facebook.com/reel/${videoId}`,
    api_response: finRes,
  };
}

async function uploadAsPageVideo({ filePath, fileSize, pageId, accessToken, title, description, privacy, publishAt, onProgress }) {
  const startForm = new FormData();
  startForm.set("upload_phase", "start");
  startForm.set("file_size", String(fileSize));
  startForm.set("access_token", accessToken);

  const startRes = await graphJson(`${GRAPH_BASE}/${pageId}/videos`, { method: "POST", body: startForm });
  const sessionId = startRes.upload_session_id;
  const videoId = startRes.video_id;
  let startOffset = Number(startRes.start_offset ?? 0);
  let endOffset = Number(startRes.end_offset ?? fileSize);

  if (!sessionId || !videoId) throw new Error(`Unexpected Page Video start response: ${JSON.stringify(startRes)}`);
  if (onProgress) onProgress(0, fileSize, "fb-video:start");

  const fd = fs.openSync(filePath, "r");
  try {
    while (startOffset < fileSize) {
      const chunkEnd = Math.min(fileSize, endOffset > startOffset ? endOffset : startOffset + 4 * 1024 * 1024);
      const len = chunkEnd - startOffset;
      const chunkBuf = Buffer.allocUnsafe(len);
      fs.readSync(fd, chunkBuf, 0, len, startOffset);

      const xferForm = new FormData();
      xferForm.set("upload_phase", "transfer");
      xferForm.set("upload_session_id", sessionId);
      xferForm.set("start_offset", String(startOffset));
      xferForm.set("access_token", accessToken);
      xferForm.set(
        "video_file_chunk",
        new Blob([chunkBuf], { type: "application/octet-stream" }),
        path.basename(filePath),
      );

      const xferRes = await graphJson(`${GRAPH_BASE}/${pageId}/videos`, { method: "POST", body: xferForm });
      startOffset = Number(xferRes.start_offset ?? chunkEnd);
      endOffset = Number(xferRes.end_offset ?? fileSize);
      if (onProgress) onProgress(Math.min(startOffset, fileSize), fileSize, "fb-video:transfer");
      if (startOffset === endOffset) break;
    }
  } finally {
    fs.closeSync(fd);
  }

  const finishForm = new FormData();
  finishForm.set("upload_phase", "finish");
  finishForm.set("upload_session_id", sessionId);
  finishForm.set("access_token", accessToken);
  if (title) finishForm.set("title", title);
  if (description) finishForm.set("description", description);

  let videoState = "PUBLISHED";
  if (publishAt) {
    videoState = "SCHEDULED";
    finishForm.set("published", "false");
    finishForm.set("scheduled_publish_time", String(Math.floor(new Date(publishAt).getTime() / 1000)));
  } else if (privacy === "draft") {
    videoState = "DRAFT";
    finishForm.set("published", "false");
    finishForm.set("unpublished_content_type", "DRAFT");
  } else {
    finishForm.set("published", "true");
  }

  const finRes = await graphJson(`${GRAPH_BASE}/${pageId}/videos`, { method: "POST", body: finishForm });
  return {
    upload_mode: "video",
    video_id: videoId,
    video_state: videoState,
    url: `https://www.facebook.com/${pageId}/videos/${videoId}`,
    api_response: finRes,
  };
}

export async function uploadVideoCaptions(videoId, captionsPath, locale = "en_US", overridePageId = null) {
  const { accessToken } = resolvePageAuth(overridePageId);
  const srtBuf = fs.readFileSync(captionsPath);
  const form = new FormData();
  form.set("access_token", accessToken);
  form.set("default_locale", locale);
  form.set("captions_file", new Blob([srtBuf], { type: "text/plain" }), `captions.${locale}.srt`);
  return graphJson(`${GRAPH_BASE}/${videoId}/captions`, { method: "POST", body: form });
}

export async function commentOnFacebookVideo(videoId, message, overridePageId = null) {
  const { accessToken } = resolvePageAuth(overridePageId);
  const form = new FormData();
  form.set("access_token", accessToken);
  form.set("message", message);
  return graphJson(`${GRAPH_BASE}/${videoId}/comments`, { method: "POST", body: form });
}

export async function listMyFacebookVideos(limit = 10, overridePageId = null) {
  const { pageId, pageName, accessToken } = resolvePageAuth(overridePageId);
  const res = await graphJson(
    `${GRAPH_BASE}/${pageId}/videos?fields=id,title,description,permalink_url,created_time,length&limit=${limit}&access_token=${encodeURIComponent(accessToken)}`,
  );
  return {
    page_id: pageId,
    page_name: pageName,
    videos: (res.data || []).map((v) => ({
      id: v.id,
      title: v.title || "(untitled)",
      duration_sec: v.length ?? null,
      created_time: v.created_time,
      url: v.permalink_url ? `https://www.facebook.com${v.permalink_url}` : `https://www.facebook.com/${pageId}/videos/${v.id}`,
    })),
  };
}

export async function uploadVideoToFacebook(opts, onProgress = null) {
  const {
    filePath,
    title = "",
    description = "",
    mode = "auto",
    privacy = "published",
    publishAt = null,
    captionsPath = null,
    locale = "en_US",
    comment = null,
    pageId: overridePageId = null,
  } = opts;

  if (!filePath || !fs.existsSync(filePath)) throw new Error(`Video file not found: ${filePath}`);
  const { pageId, pageName, accessToken } = resolvePageAuth(overridePageId);
  const stat = fs.statSync(filePath);
  const meta = await probeVideoMeta(filePath);

  let chosenMode = String(mode || "auto").toLowerCase();
  const warnings = [];
  if (chosenMode === "auto") {
    chosenMode = (meta.durationSec > 0 && meta.durationSec <= 90.0) ? "reel" : "video";
  } else if (chosenMode === "reel" && meta.durationSec > 90.0) {
    warnings.push(
      `Video is ${meta.durationSec.toFixed(1)}s (>90s Meta Reels API cap). Switching to Page Video API so upload succeeds (Facebook serves vertical 9:16 videos in Reels feed automatically).`,
    );
    chosenMode = "video";
  }

  const uploadArgs = {
    filePath,
    fileSize: stat.size,
    pageId,
    accessToken,
    title,
    description,
    privacy: String(privacy || "published").toLowerCase(),
    publishAt,
    onProgress,
  };

  const res = chosenMode === "reel"
    ? await uploadAsReel(uploadArgs)
    : await uploadAsPageVideo(uploadArgs);

  let captionsUploaded = false;
  if (captionsPath) {
    if (!fs.existsSync(captionsPath)) warnings.push(`Captions file not found: ${captionsPath}`);
    else {
      try {
        await uploadVideoCaptions(res.video_id, captionsPath, locale, pageId);
        captionsUploaded = true;
      } catch (e) {
        warnings.push(`Captions upload warning: ${e.message}`);
      }
    }
  }

  let commentId = null;
  if (comment && res.video_state === "PUBLISHED") {
    try {
      const cRes = await commentOnFacebookVideo(res.video_id, comment, pageId);
      commentId = cRes.id || null;
    } catch (e) {
      warnings.push(`First comment warning: ${e.message}`);
    }
  }

  return {
    status: "uploaded",
    platform: "facebook",
    page_id: pageId,
    page_name: pageName,
    upload_mode: res.upload_mode,
    video_id: res.video_id,
    video_state: res.video_state,
    url: res.url,
    studio_url: `https://business.facebook.com/latest/content_calendar?asset_id=${pageId}`,
    duration_sec: meta.durationSec || null,
    size_bytes: stat.size,
    captions_uploaded: captionsUploaded,
    comment_id: commentId,
    warnings,
  };
}

// =============================================================================
// INSTAGRAM REELS DIRECT LOCAL-FILE RESUMABLE UPLOADER (UP TO 15 MIN / 300 MB!)
// =============================================================================

async function resolveInstagramAuth(overridePageId = null) {
  const auth = resolvePageAuth(overridePageId);
  let igUserId = auth.igUserId;
  let igUsername = auth.igUsername;

  // Refresh linked IG account live if not cached yet!
  if (!igUserId) {
    const ig = await probeLinkedInstagram(auth.pageId, auth.accessToken);
    if (ig?.ig_user_id) {
      igUserId = ig.ig_user_id;
      igUsername = ig.ig_username;
      const cur = loadTokenData();
      if (cur && cur.page_id === auth.pageId) {
        saveTokenData({ ...cur, ig_user_id: igUserId, ig_username: igUsername });
      }
    }
  }

  if (!igUserId) {
    throw new Error(
      `No Instagram Business/Creator account linked to Facebook Page "${auth.pageName}" (${auth.pageId}). ` +
      "In Instagram App -> Settings -> Account type and tools -> Switch to Professional account (Creator/Business) -> Link it to your Facebook Page, " +
      "then grant 'instagram_basic' + 'instagram_content_publish' in Graph API Explorer and re-run `fb-login --token <NEW_TOKEN>`.",
    );
  }
  return { ...auth, igUserId, igUsername };
}

async function stageToTempHttpsUrl(filePath) {
  // 1. Lossless +faststart + exact synced stream duration prep (<2s on Termux)
  ensureOAuthDir();
  const fastPath = path.join(OAUTH_DIR, `ig_fast_${Date.now()}.mp4`);
  let srcToUpload = filePath;
  let fastCreated = false;
  try {
    await execFileAsync("ffmpeg", [
      "-y", "-v", "error", "-i", filePath, "-c", "copy", "-shortest", "-movflags", "+faststart", fastPath,
    ], { timeout: 90000 });
    srcToUpload = fastPath;
    fastCreated = true;
  } catch {
    // fallback to original MP4
  }

  // 2. Upload untouched full-HD MP4 to a temporary GitHub Release CDN asset (fast global Accept-Ranges HTTPS!)
  const repo = process.env.IG_STAGE_REPO || "GOJOSTRONG/roblox-video-studio";
  const tag = `ig-stage-${Date.now()}`;
  try {
    await execFileAsync("gh", [
      "release", "create", tag, srcToUpload,
      "--repo", repo,
      "--title", `IG Staging ${tag}`,
      "--notes", "Temporary Instagram Graph API pull asset (auto-deleted immediately after publish)",
      "--prerelease",
    ], { timeout: 300000, maxBuffer: 4 * 1024 * 1024 });

    const { stdout: relJson } = await execFileAsync("gh", [
      "release", "view", tag, "--repo", repo, "--json", "assets",
    ], { timeout: 30000 });
    const parsedRel = JSON.parse(relJson || "{}");
    const relUrl = parsedRel?.assets?.[0]?.url
      || `https://github.com/${repo}/releases/download/${tag}/${encodeURIComponent(path.basename(srcToUpload))}`;
    const { stdout: hdrs } = await execFileAsync("curl", [
      "-s", "--http1.1", "-D", "-", "-o", "/dev/null", "--max-redirs", "0", relUrl,
    ], { timeout: 30000 });
    const match = hdrs.match(/^location:\s*(.+)$/im);
    const cdnUrl = match ? match[1].trim() : relUrl;

    return {
      url: cdnUrl,
      cleanup: async () => {
        if (fastCreated) { try { fs.unlinkSync(fastPath); } catch {} }
        try {
          await execFileAsync("gh", ["release", "delete", tag, "--repo", repo, "--yes", "--cleanup-tag"], { timeout: 30000 });
        } catch {}
      },
    };
  } catch (err) {
    if (fastCreated) { try { fs.unlinkSync(fastPath); } catch {} }
    throw new Error(`GitHub CDN staging failed: ${err.message}`);
  }
}

export async function getFacebookVideoSourceUrl(fbVideoId, overridePageId = null) {
  const { accessToken } = resolvePageAuth(overridePageId);
  const res = await graphJson(
    `${GRAPH_BASE}/${fbVideoId}?fields=id,source,length,status&access_token=${encodeURIComponent(accessToken)}`,
  );
  if (!res.source) throw new Error(`Facebook video ${fbVideoId} has no ready source URL yet (status=${JSON.stringify(res.status)}).`);
  return { sourceUrl: res.source, durationSec: Number(res.length || 0) };
}

export async function commentOnInstagramMedia(mediaId, message, overridePageId = null) {
  const { userToken } = await resolveInstagramAuth(overridePageId);
  const form = new FormData();
  form.set("access_token", userToken);
  form.set("message", message);
  return graphJson(`${GRAPH_BASE}/${mediaId}/comments`, { method: "POST", body: form });
}

export async function listMyInstagramMedia(limit = 10, overridePageId = null) {
  const { igUserId, igUsername, userToken } = await resolveInstagramAuth(overridePageId);
  const res = await graphJson(
    `${GRAPH_BASE}/${igUserId}/media?fields=id,caption,media_type,permalink,timestamp,like_count,comments_count&limit=${limit}&access_token=${encodeURIComponent(userToken)}`,
  );
  return {
    ig_user_id: igUserId,
    ig_username: igUsername,
    media: res.data || [],
  };
}

/**
 * Instagram Reels Uploader (3s-15m, up to 300 MB!):
 *   - Supports instant server-to-server pull via `fbVideoId` (pulls Meta CDN `source` URL!) or `videoUrl`
 *   - Or direct local MP4 resumable upload via `rupload.facebook.com/ig-api-upload/` (auto-optimizes >24 MB files to avoid 35s rupload timeouts!)
 */
export async function uploadReelToInstagram(opts, onProgress = null) {
  const {
    filePath = null,
    videoUrl = null,
    fbVideoId = null,
    caption = "",
    shareToFeed = true,
    thumbOffsetMs = null,
    comment = null,
    pageId: overridePageId = null,
  } = opts;

  const { igUserId, igUsername, pageName, userToken } = await resolveInstagramAuth(overridePageId);
  const warnings = [];
  let resolvedUrl = videoUrl || null;
  let durationSec = null;
  let sizeBytes = null;

  if (!resolvedUrl && fbVideoId) {
    const src = await getFacebookVideoSourceUrl(fbVideoId, overridePageId);
    resolvedUrl = src.sourceUrl;
    durationSec = src.durationSec || null;
  }

  let containerId = null;
  let cleanup = () => {};

  try {
    if (resolvedUrl) {
      // Fast Path: Meta Server-to-Server Pull (Zero mobile upload bandwidth, zero rupload timeout!)
      if (onProgress) onProgress(0, 1, "ig-reel:url-init");
      const initForm = new FormData();
      initForm.set("access_token", userToken);
      initForm.set("media_type", "REELS");
      initForm.set("video_url", resolvedUrl);
      initForm.set("share_to_feed", shareToFeed ? "true" : "false");
      if (caption) initForm.set("caption", caption);
      if (thumbOffsetMs !== null && thumbOffsetMs !== undefined) {
        initForm.set("thumb_offset", String(Math.max(0, Math.round(Number(thumbOffsetMs)))));
      }
      const initRes = await graphJson(`${GRAPH_BASE}/${igUserId}/media`, { method: "POST", body: initForm });
      containerId = initRes.id;
      if (!containerId) throw new Error(`Unexpected IG media init response: ${JSON.stringify(initRes)}`);
      if (onProgress) onProgress(1, 1, "ig-reel:processing");
    } else {
      if (!filePath || !fs.existsSync(filePath)) throw new Error(`Video file not found: ${filePath}`);
      const meta = await probeVideoMeta(filePath);
      durationSec = meta.durationSec || null;
      if (meta.durationSec > 900) {
        throw new Error(`Instagram Reels max duration is 15 minutes (900s); file is ${meta.durationSec.toFixed(1)}s.`);
      }
      const stat = fs.statSync(filePath);
      sizeBytes = stat.size;

      // Meta's synchronous rupload endpoint times out on >30s / >10MB Reels.
      // For full-HD long Reels, stage lossless +faststart 1080x1920 MP4 to temporary GitHub Release CDN (auto-deleted in finally)!
      if (stat.size > 10 * 1024 * 1024 || (meta.durationSec && meta.durationSec > 30)) {
        if (onProgress) onProgress(0, stat.size, "ig-reel:staging-hd");
        const staged = await stageToTempHttpsUrl(filePath);
        cleanup = staged.cleanup;
        if (onProgress) onProgress(stat.size, stat.size, "ig-reel:url-init");
        const initForm = new FormData();
        initForm.set("access_token", userToken);
        initForm.set("media_type", "REELS");
        initForm.set("video_url", staged.url);
        initForm.set("share_to_feed", shareToFeed ? "true" : "false");
        if (caption) initForm.set("caption", caption);
        if (thumbOffsetMs !== null && thumbOffsetMs !== undefined) {
          initForm.set("thumb_offset", String(Math.max(0, Math.round(Number(thumbOffsetMs)))));
        }
        const initRes = await graphJson(`${GRAPH_BASE}/${igUserId}/media`, { method: "POST", body: initForm });
        containerId = initRes.id;
        if (!containerId) throw new Error(`Unexpected IG media init response: ${JSON.stringify(initRes)}`);
        if (onProgress) onProgress(stat.size, stat.size, "ig-reel:processing");
      } else {
        if (onProgress) onProgress(0, stat.size, "ig-reel:init");
        const initForm = new FormData();
        initForm.set("access_token", userToken);
        initForm.set("media_type", "REELS");
        initForm.set("upload_type", "resumable");
        initForm.set("share_to_feed", shareToFeed ? "true" : "false");
        if (caption) initForm.set("caption", caption);
        if (thumbOffsetMs !== null && thumbOffsetMs !== undefined) {
          initForm.set("thumb_offset", String(Math.max(0, Math.round(Number(thumbOffsetMs)))));
        }
        const initRes = await graphJson(`${GRAPH_BASE}/${igUserId}/media`, { method: "POST", body: initForm });
        containerId = initRes.id;
        const uploadUri = initRes.uri || `https://rupload.facebook.com/ig-api-upload/${GRAPH_VERSION}/${containerId}`;
        if (!containerId) throw new Error(`Unexpected IG media init response: ${JSON.stringify(initRes)}`);

        if (onProgress) onProgress(Math.floor(stat.size * 0.1), stat.size, "ig-reel:uploading");
        const buf = fs.readFileSync(filePath);
        const upRes = await fetch(uploadUri, {
          method: "POST",
          headers: { Authorization: `OAuth ${userToken}`, offset: "0", file_size: String(stat.size) },
          body: buf,
        });
        const upText = await upRes.text();
        let upJson;
        try { upJson = JSON.parse(upText); } catch { upJson = { raw: upText }; }
        if (!upRes.ok || upJson.error || upJson.success === false) {
          throw new Error(`Instagram rupload failed (HTTP ${upRes.status}): ${upText.slice(0, 350)}`);
        }
        if (onProgress) onProgress(stat.size, stat.size, "ig-reel:processing");
      }
    }

    // Poll Container Status until FINISHED
    let statusCode = "IN_PROGRESS";
    for (let attempt = 0; attempt < 80; attempt++) {
      const st = await graphJson(
        `${GRAPH_BASE}/${containerId}?fields=status_code,status&access_token=${encodeURIComponent(userToken)}`,
      );
      statusCode = st.status_code || "IN_PROGRESS";
      if (statusCode === "FINISHED" || statusCode === "PUBLISHED") break;
      if (statusCode === "ERROR" || statusCode === "EXPIRED") {
        throw new Error(`Instagram video processing failed (${statusCode}): ${st.status || JSON.stringify(st)}`);
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
    if (statusCode !== "FINISHED" && statusCode !== "PUBLISHED") {
      throw new Error(`Timed out waiting for Instagram container ${containerId} (last status: ${statusCode})`);
    }

    // Publish the Reel!
    if (onProgress) onProgress(1, 1, "ig-reel:publishing");
    const pubForm = new FormData();
    pubForm.set("access_token", userToken);
    pubForm.set("creation_id", containerId);
    const pubRes = await graphJson(`${GRAPH_BASE}/${igUserId}/media_publish`, { method: "POST", body: pubForm });
    const mediaId = pubRes.id;

    let permalink = null;
    try {
      const mInfo = await graphJson(
        `${GRAPH_BASE}/${mediaId}?fields=id,permalink,shortcode&access_token=${encodeURIComponent(userToken)}`,
      );
      permalink = mInfo.permalink || null;
    } catch {
      // non-fatal
    }

    let commentId = null;
    if (comment && mediaId) {
      try {
        const cRes = await commentOnInstagramMedia(mediaId, comment, overridePageId);
        commentId = cRes.id || null;
      } catch (e) {
        warnings.push(`IG comment warning: ${e.message}`);
      }
    }

    return {
      status: "uploaded",
      platform: "instagram",
      ig_user_id: igUserId,
      ig_username: igUsername,
      linked_page: pageName,
      media_id: mediaId,
      container_id: containerId,
      url: permalink || `https://www.instagram.com/${igUsername || ""}`,
      duration_sec: durationSec,
      size_bytes: sizeBytes,
      share_to_feed: Boolean(shareToFeed),
      comment_id: commentId,
      warnings,
    };
  } finally {
    await cleanup();
  }
}
