const gridEl = document.getElementById("grid");
const boardEl = document.querySelector(".board");
const winModalEl = document.getElementById("winModal");
const closeModalBtn = document.getElementById("closeModal");
const bgAudioEl = document.getElementById("bgAudio");
const winAudioEl = document.getElementById("winAudio");
const soundBtn = document.getElementById("soundBtn");

function openWinModal() {
  winModalEl.classList.add("is-open");
  winModalEl.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-modal");
  boardEl?.setAttribute("aria-hidden", "true");
  closeModalBtn.focus();
}

function closeWinModal() {
  winModalEl.classList.remove("is-open");
  winModalEl.setAttribute("aria-hidden", "true");
  document.body.classList.remove("has-modal");
  boardEl?.setAttribute("aria-hidden", "false");
}

function setAudioSrcFromData(audioEl) {
  if (!audioEl) return;
  const dataSrc = audioEl.dataset.src;
  if (!dataSrc) return;
  if (audioEl.getAttribute("src")) return;
  audioEl.setAttribute("src", encodeURI(dataSrc));
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function crossfade(fromEl, toEl, { durationMs = 900, toVolume = 0.35 } = {}) {
  const start = performance.now();
  const fromStart = fromEl ? fromEl.volume : 0;
  const toStart = toEl.volume;

  function step(now) {
    const t = Math.min(1, (now - start) / durationMs);
    const e = smoothstep(t);
    if (fromEl) fromEl.volume = fromStart * (1 - e);
    toEl.volume = toStart + (toVolume - toStart) * e;

    if (t < 1) {
      window.requestAnimationFrame(step);
      return;
    }

    if (fromEl) {
      fromEl.pause();
    }
  }

  window.requestAnimationFrame(step);
}

let audioStarted = false;
let audioUnlocked = false;

async function startBackgroundAudio() {
  if (!bgAudioEl) return;
  setAudioSrcFromData(bgAudioEl);
  bgAudioEl.loop = true;
  bgAudioEl.volume = 0.28;
  bgAudioEl.muted = false;
  await bgAudioEl.play();
  audioStarted = true;
  audioUnlocked = true;
  if (soundBtn) {
    soundBtn.hidden = false;
    soundBtn.textContent = "Silenciar";
  }
}

function setAllMuted(muted) {
  if (bgAudioEl) bgAudioEl.muted = muted;
  if (winAudioEl) winAudioEl.muted = muted;
  if (soundBtn) soundBtn.textContent = muted ? "Activar sonido" : "Silenciar";
}

async function ensureAudioUnlocked() {
  if (audioUnlocked) return true;
  try {
    await startBackgroundAudio();
    return true;
  } catch {
    if (soundBtn) {
      soundBtn.hidden = false;
      soundBtn.textContent = "Activar sonido";
    }
    return false;
  }
}

async function switchToWinAudio() {
  if (!winAudioEl) return;
  setAudioSrcFromData(winAudioEl);
  winAudioEl.loop = true;
  winAudioEl.volume = 0;
  if (bgAudioEl) winAudioEl.muted = bgAudioEl.muted;

  try {
    await winAudioEl.play();
  } catch {
    const unlocked = await ensureAudioUnlocked();
    if (!unlocked) return;
    try {
      await winAudioEl.play();
    } catch {
      return;
    }
  }

  crossfade(bgAudioEl, winAudioEl, { durationMs: 1000, toVolume: 0.38 });
}

function setup() {
  const cardEls = Array.from(gridEl.querySelectorAll(".card"));

  const flipped = new Set();
  let won = false;

  function isWin() {
    return [6, 7, 8].every((i) => flipped.has(i));
  }

  function onCardClick(e) {
    const btn = e.currentTarget;
    const idx = Number(btn.dataset.idx);
    if (!Number.isFinite(idx)) return;

    if (flipped.has(idx)) {
      btn.classList.remove("is-flipped");
      flipped.delete(idx);
    } else {
      btn.classList.add("is-flipped");
      flipped.add(idx);
    }

    if (!won && isWin()) {
      won = true;
      switchToWinAudio();
      window.setTimeout(openWinModal, 450);
    }
  }

  cardEls.forEach((el) => el.addEventListener("click", onCardClick));
  closeModalBtn.addEventListener("click", closeWinModal);
  winModalEl.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.dataset.close === "true") closeWinModal();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeWinModal();
  });

  ensureAudioUnlocked();

  soundBtn?.addEventListener("click", async () => {
    if (!audioUnlocked) {
      await ensureAudioUnlocked();
      return;
    }
    setAllMuted(!(bgAudioEl?.muted ?? false));
  });

  document.addEventListener(
    "pointerdown",
    async () => {
      if (!audioUnlocked) await ensureAudioUnlocked();
    },
    { once: true }
  );
}

setup();
