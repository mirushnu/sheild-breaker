import { SCORING_CONFIG } from "./config.js";

export class ScoringSystem {
  constructor(config = SCORING_CONFIG) {
    this.config = config;
    this.reset();
  }

  reset() {
    this.combo = 0;
  }

  registerCounter(kind, remainingMs) {
    if (kind !== "parry" && kind !== "block") return null;

    this.combo += 1;
    const multiplier = Math.min(
      1 + (this.combo - 1) * this.config.comboMultiplierStep,
      this.config.maxComboMultiplier,
    );
    const tenSecondIntervals = Math.max(0, Math.floor(remainingMs / 10000));
    const basePoints = kind === "parry"
      ? this.config.parryBasePoints
      : this.config.blockBasePoints;
    const bonusPerInterval = kind === "parry"
      ? this.config.parryBonusPerTenSeconds
      : this.config.blockBonusPerTenSeconds;
    const timeBonus = tenSecondIntervals * bonusPerInterval;

    return {
      kind,
      combo: this.combo,
      multiplier,
      timeBonus,
      points: Math.round((basePoints + timeBonus) * multiplier),
    };
  }

  breakCombo() {
    const previousCombo = this.combo;
    this.combo = 0;
    return previousCombo;
  }
}