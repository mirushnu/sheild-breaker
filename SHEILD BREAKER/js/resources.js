import { RESOURCE_CONFIG } from "./config.js";

export class ResourceManager {
  constructor(config = RESOURCE_CONFIG) {
    this.config = config;
    this.reset();
  }

  reset() {
    this.shields = this.clamp(
      this.config.startingShieldCharges,
      0,
      this.config.maxShieldCharges,
    );
    this.energy = this.clamp(this.config.startingEnergy, 0, this.config.maxEnergy);
  }

  update(deltaSeconds, { level, shieldHeld }) {
    if (level < 2 || !shieldHeld || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      return this.getState();
    }

    this.energy = this.clamp(
      this.energy - this.config.levelTwoShieldDrainPerSecond * deltaSeconds,
      0,
      this.config.maxEnergy,
    );
    return this.getState();
  }

  canShield(level) {
    return level < 2 || this.energy > 0;
  }

  addEnergy(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return this.energy;
    this.energy = this.clamp(this.energy + amount, 0, this.config.maxEnergy);
    return this.energy;
  }

  consumeShield() {
    if (this.shields <= 0) return false;
    this.shields = this.clamp(this.shields - 1, 0, this.config.maxShieldCharges);
    return true;
  }

  addShield(amount = 1) {
    if (!Number.isFinite(amount) || amount <= 0) return this.shields;
    this.shields = this.clamp(this.shields + amount, 0, this.config.maxShieldCharges);
    return this.shields;
  }

  getState() {
    return {
      shields: this.shields,
      maxShields: this.config.maxShieldCharges,
      energy: this.energy,
      maxEnergy: this.config.maxEnergy,
    };
  }

  clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }
}