import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import ffmpegStatic from "ffmpeg-static";

const ROOT = process.cwd();
const FRAMES_DIR = path.join(ROOT, "frames");
const OUTPUT_DIR = path.join(ROOT, "output");
const AUDIO_DIR = path.join(ROOT, "audio");

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 40;
const TOTAL_FRAMES = FPS * DURATION;

fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".png": "image/png"
};

function resolveFfmpegBinary() {
  if (typeof ffmpegStatic === "string" && fs.existsSync(ffmpegStatic)) {
    return ffmpegStatic;
  }
  return "ffmpeg";
}

function runFfmpeg(args) {
  const bin = resolveFfmpegBinary();
  execFileSync(bin, args, { stdio: "inherit" });
}

const server = http.createServer((req, res) => {
  const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const relPath = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
  const filePath = path.resolve(ROOT, relPath);

  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(4173, "127.0.0.1", resolve));

let browser;
try {
  browser = await chromium.launch({
    headless: true,
    args: ["--disable-dev-shm-usage", "--no-sandbox"]
  });

  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1
  });

  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4173/index.html?render=1", {
    waitUntil: "networkidle"
  });

  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  });

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const t = frame / FPS;
    await page.evaluate((time) => {
      if (typeof window.setHyperFrameTime === "function") {
        window.setHyperFrameTime(time);
      }
    }, t);

    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
    );

    const framePath = path.join(
      FRAMES_DIR,
      `frame_${String(frame).padStart(4, "0")}.png`
    );
    await page.screenshot({ path: framePath, type: "png" });

    if (frame % 120 === 0 || frame === TOTAL_FRAMES - 1) {
      console.log(`Rendered frame ${frame + 1}/${TOTAL_FRAMES} (t=${t.toFixed(2)}s)`);
    }
  }
} finally {
  if (browser) await browser.close();
  server.close();
}

const bgmPath = path.join(AUDIO_DIR, "bgm.mp3");
const narrationPath = path.join(AUDIO_DIR, "narration.mp3");
const outputMp4 = path.join(OUTPUT_DIR, "dancing-plague-1518.mp4");

if (!fs.existsSync(bgmPath)) {
  runFfmpeg([
    "-y",
    "-f", "lavfi",
    "-i", `anoisesrc=color=pink:amplitude=0.03:duration=${DURATION}`,
    "-af", "lowpass=f=160,volume=0.35",
    "-q:a", "4",
    bgmPath
  ]);
}

if (!fs.existsSync(narrationPath)) {
  runFfmpeg([
    "-y",
    "-f", "lavfi",
    "-i", `anullsrc=r=44100:cl=stereo:d=${DURATION}`,
    "-q:a", "4",
    narrationPath
  ]);
}

runFfmpeg([
  "-y",
  "-framerate", String(FPS),
  "-i", path.join(FRAMES_DIR, "frame_%04d.png"),
  "-i", narrationPath,
  "-i", bgmPath,
  "-filter_complex",
  "[2:a]volume=0.35[bgm];[1:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]",
  "-map", "0:v",
  "-map", "[aout]",
  "-c:v", "libx264",
  "-preset", "slow",
  "-crf", "18",
  "-pix_fmt", "yuv420p",
  "-c:a", "aac",
  "-b:a", "192k",
  "-movflags", "+faststart",
  outputMp4
]);

console.log(`Export complete: ${outputMp4}`);

