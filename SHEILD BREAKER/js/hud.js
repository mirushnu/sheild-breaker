export class HudController {
  constructor({ score, level, timer, shields, energy, energyMeter }) {
    this.elements = { score, level, timer, shields, energy, energyMeter };
    this.elapsedBeforeStartMs = 0;
    this.timerStartedAt = null;
  }

  reset({ score = 0, level = 1, totalLevels = 2, resources }) {
    this.elapsedBeforeStartMs = 0;
    this.timerStartedAt = null;
    this.setScore(score);
    this.setLevel(level, totalLevels);
    this.setResources(resources);
    this.renderTimer(0);
  }

  setScore(score) {
    this.elements.score.value = String(Math.max(0, Math.floor(score))).padStart(6, "0");
  }

  setLevel(level, totalLevels = 2) {
    const current = Math.max(1, Math.floor(level));
    const total = Math.max(current, Math.floor(totalLevels));
    this.elements.level.value = `${String(current).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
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
    this.renderTimer(this.elapsedBeforeStartMs + runningElapsedMs);
  }

  renderTimer(elapsedMs) {
    const totalSeconds = Math.floor(elapsedMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    this.elements.timer.value = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  clamp(value, minimum, maximum) {
    if (!Number.isFinite(value)) return minimum;
    return Math.min(maximum, Math.max(minimum, value));
  }
}