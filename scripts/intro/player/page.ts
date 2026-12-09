// The player in page.html: the controls, the clock, and the music.
import { IntroPlayer, type IntroData } from "./player.js";
import { SMOOTH } from "./smooth.js";

const root = document.querySelector<HTMLElement>(".player")!;
const canvas = root.querySelector("canvas")!;
const context = canvas.getContext("2d")!;
const image = context.createImageData(640, 400);
const $ = <T extends HTMLElement>(selector: string) =>
  root.querySelector<T>(selector)!;
const playButton = $<HTMLButtonElement>(".play");
const bigPlay = $<HTMLButtonElement>(".big-play");
const muteButton = $<HTMLButtonElement>(".mute");
const level = $<HTMLInputElement>(".level");
const fullscreenButton = $<HTMLButtonElement>(".fullscreen");

const bar = $(".bar");
const segmentsBox = $(".segments");
const knob = $(".knob");
const tip = $(".tip");
const time = $(".time");
const chapterLabel = $(".chapter");
const controls = $(".controls");

// The data is in the page (index.ts puts it there): the trace as JSON, the
// pictures gzipped and the music as MP3, both in base64.
const embedded = (id: string) => document.getElementById(id)!.textContent!;
const bytes = async (id: string) =>
  new Uint8Array(
    await (
      await fetch(`data:application/octet-stream;base64,${embedded(id)}`)
    ).arrayBuffer(),
  );

async function unpack(gzipped: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([gzipped as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const data = JSON.parse(embedded("intro-trace")) as IntroData;
const pictures = await unpack(await bytes("intro-pictures"));
const player = new IntroPlayer(data, pictures);
const end = player.secondsAt(data.ticks);

// Chapters on the seek bar: each from where its scene starts to the next,
// the first from the beginning.
const chapters = data.chapters.map((chapter, index) => ({
  title: chapter.title,
  start: index === 0 ? 0 : player.secondsAt(chapter.tick),
}));
const segments = chapters.map((chapter, index) => {
  const finish = chapters[index + 1]?.start ?? end;
  const segment = document.createElement("div");
  segment.className = "segment";
  segment.style.flexGrow = String(finish - chapter.start);
  const fill = document.createElement("div");
  fill.className = "fill";
  segment.append(fill);
  segmentsBox.append(segment);
  return { ...chapter, finish, segment, fill };
});
const chapterAt = (seconds: number) => {
  let current = segments[0]!;
  for (const segment of segments)
    if (seconds >= segment.start) current = segment;
  return current;
};

// The position in seconds: while playing, the audio clock (or the page's,
// before the music is loaded) since `startedAt`; while paused, `pausedAt`.
let audio: AudioContext | undefined;
let music: AudioBuffer | undefined;
let source: AudioBufferSourceNode | undefined;
let gain: GainNode | undefined;
let playing = false;
let started = false;
let startedAt = 0;
let pausedAt = 0;
let volume = 1;
let muted = false;

const clock = () => (audio ? audio.currentTime : performance.now() / 1000);
const position = () =>
  Math.min(end, Math.max(0, playing ? clock() - startedAt : pausedAt));

const format = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function draw(): void {
  const seconds = position();
  const tick = player.tickAt(seconds);
  // Smoothing (smooth.ts) changes the picture between
  // ticks, so it draws every frame.
  if (player.seek(tick) || SMOOTH) {
    player.render(image, tick);
    context.putImageData(image, 0, 0);
  }
  time.textContent = `${format(seconds)} / ${format(end)}`;
  chapterLabel.textContent = chapterAt(seconds).title;
  for (const segment of segments)
    segment.fill.style.transform = `scaleX(${Math.min(1, Math.max(0, (seconds - segment.start) / (segment.finish - segment.start)))})`;
  knob.style.left = `${(seconds / end) * 100}%`;
  bar.setAttribute("aria-valuenow", String(Math.round(seconds)));
  bar.setAttribute(
    "aria-valuetext",
    `${format(seconds)}, ${chapterAt(seconds).title}`,
  );
  if (playing && seconds >= end) {
    pause();
    root.classList.add("ended");
  }
  if (playing) requestAnimationFrame(draw);
}

function applyVolume(): void {
  if (gain) gain.gain.value = muted ? 0 : volume;
  root.classList.toggle("muted", muted || volume === 0);
  muteButton.setAttribute("aria-label", muted ? "Unmute" : "Mute");
  level.value = String(muted ? 0 : volume);
}

/** Starts the music at `seconds` into the opening. */
function startMusic(seconds: number): void {
  if (!audio || !music || !gain) return;
  let offset = seconds - data.musicStart;
  let when = audio.currentTime;
  if (offset < 0) {
    when -= offset;
    offset = 0;
  }
  if (offset >= music.duration) return;
  source = audio.createBufferSource();
  source.buffer = music;
  source.connect(gain);
  source.start(when, offset);
}

function stopMusic(): void {
  source?.stop();
  source = undefined;
}

async function play(): Promise<void> {
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.connect(audio.destination);
    applyVolume();
    playButton.disabled = bigPlay.disabled = true;
    root.classList.add("loading");
    music = await audio.decodeAudioData(
      (await bytes("intro-music")).buffer as ArrayBuffer,
    );
    root.classList.remove("loading");
    playButton.disabled = bigPlay.disabled = false;
  }
  await audio.resume();
  if (pausedAt >= end) pausedAt = 0;
  startedAt = clock() - pausedAt;
  playing = started = true;
  root.classList.remove("paused", "ended", "fresh");
  playButton.setAttribute("aria-label", "Pause");
  startMusic(pausedAt);
  wake();
  requestAnimationFrame(draw);
}

function pause(): void {
  pausedAt = position();
  playing = false;
  stopMusic();
  root.classList.add("paused");
  root.classList.remove("idle");
  playButton.setAttribute("aria-label", "Play");
}

const toggle = () => (playing ? pause() : void play());

function seek(seconds: number): void {
  seconds = Math.min(end, Math.max(0, seconds));
  root.classList.remove("ended", "fresh");
  if (playing) {
    stopMusic();
    startedAt = clock() - seconds;
    startMusic(seconds);
  } else {
    pausedAt = seconds;
    draw();
  }
}

// The controls hide while playing once the pointer rests on the picture.
let idleTimer: number | undefined;
function wake(): void {
  root.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    if (playing && !controls.matches(":hover")) root.classList.add("idle");
  }, 2500);
}
root.addEventListener("pointermove", wake);
root.addEventListener("pointerleave", () => {
  if (playing) root.classList.add("idle");
});

// The seek bar: hover shows the chapter and time there; press and drag
// to seek.
const secondsAtPointer = (event: PointerEvent) => {
  const box = bar.getBoundingClientRect();
  return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * end;
};
bar.addEventListener("pointermove", (event) => {
  const seconds = secondsAtPointer(event);
  const chapter = chapterAt(seconds);
  tip.hidden = false;
  tip.querySelector(".tip-title")!.textContent = chapter.title;
  tip.querySelector(".tip-time")!.textContent = format(seconds);
  const box = bar.getBoundingClientRect();
  const half = tip.offsetWidth / 2;
  tip.style.left = `${Math.min(box.width - half, Math.max(half, event.clientX - box.left))}px`;
  for (const segment of segments)
    segment.segment.classList.toggle("hovered", segment === chapter);
});
bar.addEventListener("pointerleave", () => {
  tip.hidden = true;
  for (const segment of segments) segment.segment.classList.remove("hovered");
});
let resumeAfterScrub = false;
bar.addEventListener("pointerdown", (event) => {
  bar.setPointerCapture(event.pointerId);
  resumeAfterScrub = playing;
  if (playing) pause();
  root.classList.add("scrubbing");
  seek(secondsAtPointer(event));
});
bar.addEventListener("pointermove", (event) => {
  if (bar.hasPointerCapture(event.pointerId)) seek(secondsAtPointer(event));
});
bar.addEventListener("pointerup", (event) => {
  bar.releasePointerCapture(event.pointerId);
  root.classList.remove("scrubbing");
  if (resumeAfterScrub) void play();
});

playButton.addEventListener("click", toggle);
bigPlay.addEventListener("click", toggle);
canvas.addEventListener("click", toggle);
muteButton.addEventListener("click", () => {
  if (!muted && volume === 0) volume = 1;
  else muted = !muted;
  applyVolume();
});
level.addEventListener("input", () => {
  volume = Number(level.value);
  muted = false;
  applyVolume();
});
fullscreenButton.addEventListener("click", () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void root.requestFullscreen();
});
document.addEventListener("fullscreenchange", () => {
  const full = document.fullscreenElement === root;
  root.classList.toggle("full", full);
  fullscreenButton.setAttribute(
    "aria-label",
    full ? "Exit full screen" : "Full screen",
  );
});
root.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLInputElement) return;
  const keys: Record<string, () => void> = {
    " ": toggle,
    k: toggle,
    ArrowLeft: () => seek(position() - 5),
    ArrowRight: () => seek(position() + 5),
    m: () => muteButton.click(),
    f: () => fullscreenButton.click(),
  };
  const action = keys[event.key];
  if (!action || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  wake();
  action();
});

bar.setAttribute("aria-valuemax", String(Math.round(end)));
root.classList.add("fresh");
playButton.disabled = bigPlay.disabled = false;
draw();
