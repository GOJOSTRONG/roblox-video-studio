#!/usr/bin/env node
/**
 * Official YouTube Data API v3 Resumable Upload CLI (`yt-upload`) for Termux
 * Example:
 *   yt-upload \
 *     --file "/storage/emulated/0/Download/Yt shorts/carry-my-bags-ep3-red-gate.mp4" \
 *     --title "He Told Them Not to Touch His Bags... (Part 3) #shorts #roblox #fyp" \
 *     --description "Part 3: Red Gate & The Goblin King! #shorts #roblox #fyp" \
 *     --tags "roblox,robloxstory,shorts,fyp,anime" \
 *     --privacy private
 */
import { uploadVideoToYouTube } from "./yt_api.mjs";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith("--")) continue;
    const key = k.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.help || !args.file || !args.title) {
  console.log(`Usage: yt-upload --file <video.mp4> --title "<Title>" [options]
Options:
  --description "<text>"      Video description (or --description-file <path.txt>)
  --tags "tag1,tag2,fyp"      Comma-separated tags
  --privacy private|unlisted|public   Default: private
  --category 24               YouTube categoryId (24=Entertainment, 20=Gaming, 1=Film)
  --made-for-kids false       Default: false
  --synthetic-media false     YouTube altered/AI content flag (Default: false = No)
  --thumbnail <thumb.jpg>     Optional custom thumbnail
  --captions <subs.srt>       Optional SRT caption track
  --publish-at <ISO-8601>     Optional scheduled publish UTC time (forces private until publishAt)`);
  process.exit(args.help ? 0 : 1);
}

import fs from "node:fs";
const description = args["description-file"]
  ? fs.readFileSync(args["description-file"], "utf8")
  : (args.description || "");

let lastPct = -5;
const result = await uploadVideoToYouTube(
  {
    filePath: args.file,
    title: args.title,
    description,
    tags: args.tags || "",
    categoryId: args.category || "24",
    privacyStatus: args.privacy || "private",
    madeForKids: String(args["made-for-kids"] || "false").toLowerCase() === "true",
    containsSyntheticMedia: String(args["synthetic-media"] || "false").toLowerCase() === "true",
    publishAt: args["publish-at"] || null,
    thumbnailPath: args.thumbnail || null,
    captionsPath: args.captions || null,
  },
  (bytesRead, total) => {
    const pct = Math.floor((bytesRead / total) * 100);
    if (pct >= lastPct + 5 || pct === 100) {
      lastPct = pct;
      process.stdout.write(`\r[yt-upload] Uploading... ${pct}% (${(bytesRead / 1e6).toFixed(1)} / ${(total / 1e6).toFixed(1)} MB)`);
    }
  },
);
console.log("\n\n[yt-upload] COMPLETE:");
console.log(JSON.stringify(result, null, 2));
