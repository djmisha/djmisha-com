import { CLIENT_EVENT_CATALOG } from './catalog.js';

const CONFETTI_COLORS = CLIENT_EVENT_CATALOG.confirm_confetti.colors;

let confettiInstance = null;
let confettiLoader = null;
let importConfetti = () => import('canvas-confetti');

export function setConfettiImporter(importer) {
  importConfetti = importer;
  confettiInstance = null;
  confettiLoader = null;
}

export function resetConfettiState() {
  confettiInstance = null;
  confettiLoader = null;
  importConfetti = () => import('canvas-confetti');
}

export function prefersReducedMotion(win = window) {
  return Boolean(
    win.matchMedia &&
    win.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
}

export function confettiOrigin(event, button, win = window) {
  const width = win.innerWidth || 1;
  const height = win.innerHeight || 1;
  const clientX = event?.clientX;
  const clientY = event?.clientY;
  const usePointer =
    Number.isFinite(clientX) &&
    Number.isFinite(clientY) &&
    !(clientX === 0 && clientY === 0);

  let x;
  let y;
  if (usePointer) {
    x = clientX / width;
    y = clientY / height;
  } else if (button && typeof button.getBoundingClientRect === 'function') {
    const rect = button.getBoundingClientRect();
    x = (rect.left + rect.width / 2) / width;
    y = (rect.top + rect.height / 2) / height;
  } else {
    x = 0.5;
    y = 0.5;
  }

  return {
    x: Math.min(1, Math.max(0, x)),
    y: Math.min(1, Math.max(0, y)),
  };
}

export async function loadConfetti() {
  if (confettiInstance) return confettiInstance;
  if (!confettiLoader) {
    confettiLoader = Promise.resolve(importConfetti()).then((mod) => {
      confettiInstance = mod.default || mod;
      return confettiInstance;
    });
  }
  return confettiLoader;
}

export function fireConfirmCelebration(confetti, origin) {
  const base = {
    origin,
    colors: CONFETTI_COLORS,
    disableForReducedMotion: true,
    zIndex: 1200,
  };

  confetti({
    ...base,
    particleCount: 90,
    spread: 78,
    startVelocity: 38,
    gravity: 0.7,
    decay: 0.92,
    ticks: 220,
    scalar: 0.95,
  });
  confetti({
    ...base,
    particleCount: 55,
    spread: 110,
    startVelocity: 28,
    gravity: 0.65,
    decay: 0.91,
    ticks: 240,
    scalar: 0.8,
    angle: 60,
  });
  confetti({
    ...base,
    particleCount: 55,
    spread: 110,
    startVelocity: 28,
    gravity: 0.65,
    decay: 0.91,
    ticks: 240,
    scalar: 0.8,
    angle: 120,
  });
  confetti({
    ...base,
    particleCount: 40,
    spread: 360,
    startVelocity: 18,
    gravity: 0.55,
    decay: 0.9,
    ticks: 200,
    scalar: 0.7,
  });
}

export async function celebrateConfirm(event, button, win = window) {
  if (prefersReducedMotion(win)) return false;
  const origin = confettiOrigin(event, button, win);
  const confetti = await loadConfetti();
  if (!confetti || prefersReducedMotion(win)) return false;
  fireConfirmCelebration(confetti, origin);
  return true;
}
