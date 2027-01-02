#!/usr/bin/env node
/**
 * Official Meta Graph API Instagram Reels Local-File Uploader CLI (`ig-upload`) for Termux
 * Uses the same connected Meta Page token as `fb-login` (zero external video hosting required!).
 *
 * Example:
 *   ig-upload \
 *     --file "/storage/emulated/0/Download/Yt shorts/blockspin-buffet.mp4" \
 *     --caption "In This Town, You Beat the Chef at BlockSpin Just to Eat! 🍰 #reels #roblox #blockspin" \
 *     --comment "Who was your favorite chef? 🐱🍰"
 */
import fs from "node:fs";
import { uploadReelToInstagram } from "./fb_api.mjs";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith("--")) continue;
    const key = k.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.help || (!args.file && !args["fb-video-id"] && !args["video-url"])) {
  console.log(`Usage: ig-upload (--file <video.mp4> | --fb-video-id <FB_ID> | --video-url <URL>) [options]
Options:
  --file <video.mp4>              Local MP4 path (auto-optimizes >24 MB for Meta rupload)
  --fb-video-id <FB_ID>           Instant server-to-server pull from an already-uploaded Facebook video!
  --video-url <https://...>       Direct public HTTPS MP4 URL
  --caption "<text>"              Reel caption with hashtags (or --caption-file <path.txt>)
  --share-to-feed true|false      Also show Reel on main IG profile grid (default: true)
  --thumb-offset-ms <ms>          Optional cover frame timestamp in milliseconds
  --comment "<text>"              Optional first creator comment posted right after publish
  --page-id <PAGE_ID>             Optional Facebook Page ID whose linked IG account to post to`);
  process.exit(args.help ? 0 : 1);
}

const caption = args["caption-file"]
  ? fs.readFileSync(args["caption-file"], "utf8")
  : (args.caption || "");
const shareToFeed = String(args["share-to-feed"] ?? "true").toLowerCase() !== "false";

const result = await uploadReelToInstagram(
  {
    filePath: args.file || null,
    fbVideoId: args["fb-video-id"] || null,
    videoUrl: args["video-url"] || null,
    caption,
    shareToFeed,
    thumbOffsetMs: args["thumb-offset-ms"] ? Number(args["thumb-offset-ms"]) : null,
    comment: args.comment || null,
    pageId: args["page-id"] || null,
  },
  (bytesSent, total, phase) => {
    const info = total > 1 ? `${(bytesSent / 1e6).toFixed(1)} / ${(total / 1e6).toFixed(1)} MB` : "";
    process.stdout.write(`\r[ig-upload] (${phase}) ${info}   `);
  },
);

console.log("\n\n[ig-upload] COMPLETE:");
console.log(JSON.stringify(result, null, 2));
