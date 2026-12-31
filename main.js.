const DURATION = 40.0;

const SCENES = [
  { id: "scene-1", start: 0.0,  end: 4.5 },
  { id: "scene-2", start: 4.5,  end: 10.2 },
  { id: "scene-3", start: 10.2, end: 16.0 },
  { id: "scene-4", start: 16.0, end: 22.5 },
  { id: "scene-5", start: 22.5, end: 29.0 },
  { id: "scene-6", start: 29.0, end: 34.5 },
  { id: "scene-7", start: 34.5, end: 40.0 }
];

const SUBTITLES = [
  { start: 0.0,  end: 4.4,  text: "In July 1518, a medieval city watched people dance until they collapsed." },
  { start: 4.6,  end: 10.0, text: "It began in Strasbourg, when Frau Troffea stepped out—and started dancing." },
  { start: 10.3, end: 15.8, text: "Chroniclers say there was no music, yet she moved for nearly a week." },
  { start: 16.1, end: 22.3, text: "Within a month, records suggest as many as 400 residents joined her." },
  { start: 22.6, end: 28.8, text: "City leaders built stages and hired musicians to make them 'dance it out.'" },
  { start: 29.1, end: 34.3, text: "Some claim dozens died—though the exact toll is still debated today." },
  { start: 34.6, end: 39.8, text: "Ergot fungus? Mass stress hysteria? 500 years later, no one knows." }
];

const viewport = document.getElementById("viewport");
const subtitleBox = document.getElementById("subtitle-box");
const progressFill = document.getElementById("progress-fill");
const flashEl = document.getElementById("flash-transition");
const playBtn = document.getElementById("play-btn");
const restartBtn = document.getElementById("restart-btn");
const scrubber = document.getElementById("scrubber");
const timeDisplay = document.getElementById("time-display");
const dayCounter = document.getElementById("day-counter");

const isRenderMode = new URLSearchParams(window.location.search).get("render") === "1";

// Populate multi-character crowd in Scene 4 using shared townsman rig
const crowdLayer = document.getElementById("crowd-layer");
const crowdPositions = [
  [140, 1180, 0.72, 0.0],
  [310, 1150, 0.68, 0.3],
  [770, 1150, 0.68, 0.6],
  [940, 1180, 0.72, 0.9],
  [210, 1290, 0.82, 1.2],
  [870, 1290, 0.82, 1.5],
  [110, 1380, 0.90, 1.8],
  [970, 1380, 0.90, 2.1]
];

const crowdNodes = crowdPositions.map(([x, y, s, phase]) => {
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#rig-townsman");
  g.appendChild(use);
  crowdLayer.appendChild(g);
  return { g, x, y, s, phase };
});

function fitViewport() {
  if (isRenderMode) {
    document.body.classList.add("render-mode");
    viewport.style.transform = "scale(1)";
    return;
  }
  const scale = Math.min(
    (window.innerWidth - 40) / 1080,
    (window.innerHeight - 90) / 1920
  );
  viewport.style.transform = `scale(${scale})`;
}
window.addEventListener("resize", fitViewport);
fitViewport();

// Dark historical documentary procedural Web Audio engine (preview only)
let audioCtx = null;
let droneGain = null;

function initAudio() {
  if (audioCtx || isRenderMode) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const droneOsc = audioCtx.createOscillator();
  const subOsc = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  droneGain = audioCtx.createGain();
  droneOsc.type = "sawtooth";
  droneOsc.frequency.value = 73.42;
  subOsc.type = "sine";
  subOsc.frequency.value = 36.71;
  filter.type = "lowpass";
  filter.frequency.value = 180;
  droneGain.gain.value = 0.0;
  droneOsc.connect(filter);
  subOsc.connect(filter);
  filter.connect(droneGain);
  droneGain.connect(audioCtx.destination);
  droneOsc.start();
  subOsc.start();
}

function playTransitionHit() {
  if (!audioCtx || isRenderMode) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(125, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(38, audioCtx.currentTime + 0.24);
  gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.28);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.3);
}

// Deterministic timeline synchronization for both browser preview and Playwright/FFmpeg
function syncSceneAnimations(t, activeScene) {
  const localT = Math.max(0, t - activeScene.start);
  const sceneDur = Math.max(0.001, activeScene.end - activeScene.start);
  const progress = Math.min(1, localT / sceneDur);

  const svg = document.querySelector(`#${activeScene.id} .scene-svg`);
  if (svg) {
    let camTransform = "scale(1)";
    if (svg.classList.contains("cam-push-in")) {
      camTransform = `scale(${(1 + 0.1 * progress).toFixed(4)})`;
    } else if (svg.classList.contains("cam-zoom-out")) {
      camTransform = `scale(${(1.12 - 0.12 * progress).toFixed(4)})`;
    } else if (svg.classList.contains("cam-pan-right")) {
      const tx = -26 + 52 * progress;
      const sc = 1.09 - 0.04 * progress;
      camTransform = `translate(${tx.toFixed(2)}px, 0px) scale(${sc.toFixed(4)})`;
    } else if (svg.classList.contains("cam-tilt-up")) {
      const ty = 34 - 52 * progress;
      const sc = 1.08 - 0.06 * progress;
      camTransform = `translate(0px, ${ty.toFixed(2)}px) scale(${sc.toFixed(4)})`;
    }
    svg.style.animation = "none";
    svg.style.transform = camTransform;
  }

  // Scene 1 Frau Troffea slow sway
  const s1Frau = document.querySelector("#scene-1 .dance-slow");
  if (s1Frau) {
    const rot = Math.sin(t * Math.PI * 1.1) * 5;
    s1Frau.style.animation = "none";
    s1Frau.setAttribute("transform", `translate(540, 1300) scale(1.18) rotate(${rot.toFixed(2)})`);
  }

  // Scene 2 Frau Troffea bounce
  const s2Frau = document.querySelector("#scene-2 .dance-fast");
  if (s2Frau) {
    const wave = Math.sin(t * Math.PI * 4.1);
    const tx = 520 + wave * 15;
    const ty = 1277 - Math.abs(wave) * 13;
    const rot = wave * 8;
    s2Frau.style.animation = "none";
    s2Frau.setAttribute("transform", `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(1.24) rotate(${rot.toFixed(2)})`);
  }

  // Scene 3 orbit, day counter, and frantic dance
  if (activeScene.id === "scene-3") {
    const day = Math.min(6, Math.max(1, Math.ceil((localT / sceneDur) * 6)));
    dayCounter.textContent = `DAY ${day}`;

    const orbit = document.querySelector("#scene-3 .orbit-spin");
    if (orbit) {
      const deg = (localT / sceneDur) * 360;
      orbit.style.animation = "none";
      orbit.setAttribute("transform", `translate(540, 590) rotate(${deg.toFixed(2)})`);
    }

    const s3Frau = document.querySelector("#scene-3 .dance-frantic");
    if (s3Frau) {
      const wave = Math.sin(t * Math.PI * 7.6);
      const ty = 1261 - Math.abs(wave) * 13;
      const rot = wave * 10;
      s3Frau.style.animation = "none";
      s3Frau.setAttribute("transform", `translate(540, ${ty.toFixed(2)}) scale(1.22) rotate(${rot.toFixed(2)})`);
    }
  }

  // Scene 4 animated crowd + Frau Troffea
  if (activeScene.id === "scene-4") {
    crowdNodes.forEach(({ g, x, y, s, phase }) => {
      const wave = Math.sin(t * 6.5 + phase);
      const bounceY = y - Math.abs(wave) * 18;
      const rot = wave * 7;
      g.setAttribute("transform", `translate(${x}, ${bounceY.toFixed(2)}) scale(${s}) rotate(${rot.toFixed(2)})`);
    });

    const s4Frau = document.querySelector("#scene-4 .dance-fast");
    if (s4Frau) {
      const wave = Math.sin(t * Math.PI * 4.1);
      const tx = 540 + wave * 14;
      const ty = 1270 - Math.abs(wave) * 12;
      const rot = wave * 7;
      s4Frau.style.animation = "none";
      s4Frau.setAttribute("transform", `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(1.18) rotate(${rot.toFixed(2)})`);
    }
  }

  // Scene 5 musicians bobbing
  if (activeScene.id === "scene-5") {
    const m1 = document.querySelector("#scene-5 .musician-bob");
    const m2 = document.querySelector("#scene-5 .musician-bob-delay");
    if (m1) {
      const y1 = -Math.abs(Math.sin(t * Math.PI * 3.8)) * 14;
      m1.style.animation = "none";
      m1.setAttribute("transform", `translate(320, ${(960 + y1).toFixed(2)}) scale(0.95)`);
    }
    if (m2) {
      const y2 = -Math.abs(Math.sin(t * Math.PI * 3.8 + Math.PI / 2)) * 14;
      m2.style.animation = "none";
      m2.setAttribute("transform", `translate(750, ${(960 + y2).toFixed(2)}) scale(0.95)`);
    }
  }
}

let currentTime = 0;
let isPlaying = false;
let lastFrameTime = null;
let lastSceneId = "scene-1";
let flashTimeout = null;

function renderAtTime(t) {
  currentTime = Math.max(0, Math.min(DURATION, t));
  progressFill.style.width = `${(currentTime / DURATION) * 100}%`;
  scrubber.value = currentTime.toFixed(2);
  timeDisplay.textContent = `${currentTime.toFixed(1)}s / ${DURATION.toFixed(1)}s`;

  const activeScene =
    SCENES.find((s) => currentTime >= s.start && currentTime < s.end) ||
    SCENES[SCENES.length - 1];

  if (activeScene.id !== lastSceneId) {
    lastSceneId = activeScene.id;
    if (!isRenderMode) {
      flashEl.style.transition = "opacity 0.16s ease-out";
      flashEl.style.opacity = "0.28";
      clearTimeout(flashTimeout);
      flashTimeout = setTimeout(() => {
        flashEl.style.opacity = "0";
      }, 140);
      playTransitionHit();
    } else {
      const intoScene = currentTime - activeScene.start;
      flashEl.style.transition = "none";
      flashEl.style.opacity = intoScene < 0.16 ? String(0.28 * (1 - intoScene / 0.16)) : "0";
    }
  } else if (isRenderMode) {
    const intoScene = currentTime - activeScene.start;
    flashEl.style.transition = "none";
    flashEl.style.opacity = intoScene < 0.16 ? String(0.28 * (1 - intoScene / 0.16)) : "0";
  }

  SCENES.forEach((s) => {
    const el = document.getElementById(s.id);
    if (!el) return;
    const isActive = s.id === activeScene.id;
    el.classList.toggle("active", isActive);
    if (isRenderMode) {
      el.style.transition = "none";
      el.style.opacity = isActive ? "1" : "0";
    }
  });

  syncSceneAnimations(currentTime, activeScene);

  const activeSub = SUBTITLES.find(
    (sub) => currentTime >= sub.start && currentTime <= sub.end
  );
  if (activeSub) {
    subtitleBox.textContent = activeSub.text;
    subtitleBox.classList.add("visible");
    if (isRenderMode) {
      subtitleBox.style.transition = "none";
      subtitleBox.style.opacity = "1";
    }
  } else {
    subtitleBox.classList.remove("visible");
    if (isRenderMode) {
      subtitleBox.style.transition = "none";
      subtitleBox.style.opacity = "0";
    }
  }
}

window.setHyperFrameTime = renderAtTime;

function tick(now) {
  if (!isPlaying) return;
  if (lastFrameTime === null) lastFrameTime = now;
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;
  renderAtTime(currentTime + dt);
  if (currentTime >= DURATION) {
    isPlaying = false;
    playBtn.textContent = "Play (with Audio)";
    if (droneGain && audioCtx) {
      droneGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.2);
    }
    lastFrameTime = null;
    return;
  }
  requestAnimationFrame(tick);
}

playBtn.addEventListener("click", () => {
  initAudio();
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  if (currentTime >= DURATION) currentTime = 0;
  isPlaying = !isPlaying;
  playBtn.textContent = isPlaying ? "Pause" : "Play (with Audio)";
  if (droneGain && audioCtx) {
    droneGain.gain.setTargetAtTime(isPlaying ? 0.14 : 0, audioCtx.currentTime, 0.25);
  }
  if (isPlaying) {
    lastFrameTime = null;
    requestAnimationFrame(tick);
  }
});

restartBtn.addEventListener("click", () => {
  renderAtTime(0);
});

scrubber.addEventListener("input", (e) => {
  renderAtTime(parseFloat(e.target.value));
});

renderAtTime(0);

