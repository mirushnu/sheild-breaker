export class HudController {
  constructor({ score, level, timer, shields, energy, energyMeter }) {
    this.elements = { score, level, timer, shields, energy, energyMeter };
    this.elapsedBeforeStartMs = 0;
    this.timerStartedAt = null;
  }

  reset({ score = 0, level = 1, resources, countdownMs = 90000 }) {
    this.elapsedBeforeStartMs = 0;
    this.timerStartedAt = null;
    this.countdownDurationMs = Math.max(0, countdownMs);
    this.setScore(score);
    this.setLevel(level);
    this.setResources(resources);
    this.renderTimer(this.countdownDurationMs);
  }

  setScore(score) {
    this.elements.score.value = String(Math.max(0, Math.floor(score))).padStart(6, "0");
  }

  setLevel(level) {
    this.elements.level.value = String(Math.max(1, Math.floor(level))).padStart(2, "0");
  }

  setResources({ shields, maxShields, energy, maxEnergy }) {
    const safeMaxShields = Math.max(0, maxShields);
    const safeMaxEnergy = Math.max(0, maxEnergy);
    const safeShields = this.clamp(shields, 0, safeMaxShields);
    const safeEnergy = this.clamp(energy, 0, safeMaxEnergy);

    this.elements.shields.value = String(Math.floor(safeShields)).padStart(2, "0");
    this.elements.energy.value = String(Math.floor(safeEnergy)).padStart(3, "0");
    this.elements.energyMeter.max = safeMaxEnergy;
    this.elements.energyMeter.value = safeEnergy;
    this.elements.energyMeter.setAttribute(
      "aria-valuetext",
      `${Math.floor(safeEnergy)} of ${safeMaxEnergy}`,
    );
  }

  startTimer(now = performance.now()) {
    if (this.timerStartedAt === null) this.timerStartedAt = now;
  }

  stopTimer(now = performance.now()) {
    if (this.timerStartedAt === null) return;
    this.elapsedBeforeStartMs += Math.max(0, now - this.timerStartedAt);
    this.timerStartedAt = null;
    this.updateTimer(now);
  }

  updateTimer(now = performance.now()) {
    const runningElapsedMs = this.timerStartedAt === null
      ? 0
      : Math.max(0, now - this.timerStartedAt);
    const remainingMs = Math.max(
      0,
      this.countdownDurationMs - this.elapsedBeforeStartMs - runningElapsedMs,
    );
    this.renderTimer(remainingMs);
    return remainingMs;
  }

  renderTimer(remainingMs) {
    const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    this.elements.timer.value = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  clamp(value, minimum, maximum) {
    if (!Number.isFinite(value)) return minimum;
    return Math.min(maximum, Math.max(minimum, value));
  }
}