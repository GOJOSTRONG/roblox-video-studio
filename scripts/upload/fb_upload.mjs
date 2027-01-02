#!/usr/bin/env node
/**
 * Official Meta Graph API Facebook Reels & Page Video Uploader CLI (`fb-upload`) for Termux
 *
 * Examples:
 *   fb-upload \
 *     --file "/storage/emulated/0/Download/Yt shorts/blockspin-buffet.mp4" \
 *     --title "In This Town, You Beat the Chef at BlockSpin Just to Eat! 🍰" \
 *     --description "Win = giant cake feast! Lose = 1 dry cracker! #reels #roblox #blockspin" \
 *     --captions "/data/data/com.termux/files/home/video-studio/export/subtitles/blockspin-buffet.srt" \
 *     --comment "Who was your favorite chef? 🐱🍰"
 */
import fs from "node:fs";
import { uploadVideoToFacebook } from "./fb_api.mjs";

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
if (args.help || !args.file) {
  console.log(`Usage: fb-upload --file <video.mp4> [options]
Options:
  --title "<Title>"               Video / Reel title
  --description "<text>"          Caption / description (or --description-file <path.txt>)
  --mode auto|reel|video          Default: auto (<=90s -> Reels API; >90s -> Resumable Page Video API)
  --privacy published|draft|scheduled   Default: published
  --publish-at <ISO-8601>         Optional scheduled UTC publish time (implies scheduled)
  --captions <subs.srt>           Optional SRT caption track (auto-formatted as captions.<locale>.srt)
  --locale en_US                  Caption locale (default: en_US)
  --comment "<text>"              Optional first creator comment posted right after publishing
  --page-id <PAGE_ID>             Optional target Facebook Page ID override`);
  process.exit(args.help ? 0 : 1);
}

const description = args["description-file"]
  ? fs.readFileSync(args["description-file"], "utf8")
  : (args.description || "");

let lastPct = -5;
const result = await uploadVideoToFacebook(
  {
    filePath: args.file,
    title: args.title || "",
    description,
    mode: args.mode || "auto",
    privacy: args.privacy || "published",
    publishAt: args["publish-at"] || null,
    captionsPath: args.captions || null,
    locale: args.locale || "en_US",
    comment: args.comment || null,
    pageId: args["page-id"] || null,
  },
  (bytesSent, total, phase) => {
    const pct = total > 0 ? Math.floor((bytesSent / total) * 100) : 0;
    if (pct >= lastPct + 5 || pct === 100 || phase.endsWith(":start")) {
      lastPct = pct;
      process.stdout.write(`\r[fb-upload] (${phase}) ${pct}% (${(bytesSent / 1e6).toFixed(1)} / ${(total / 1e6).toFixed(1)} MB)`);
    }
  },
);

console.log("\n\n[fb-upload] COMPLETE:");
console.log(JSON.stringify(result, null, 2));
