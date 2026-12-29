import { RESOURCE_CONFIG } from "./config.js";

export class ResourceManager {
  constructor(config = RESOURCE_CONFIG) {
    this.config = config;
    this.resourceRules = null;
    this.reset();
  }

  reset(resourceRules = this.resourceRules) {
    this.resourceRules = resourceRules;
    const limits = this.getLimits();
    this.shields = this.clamp(
      this.config.startingShieldCharges,
      0,
      limits.maxShields,
    );
    this.energy = this.clamp(this.config.startingEnergy, 0, limits.maxEnergy);
  }

  setRules(resourceRules) {
    this.resourceRules = resourceRules;
    const limits = this.getLimits();
    this.shields = this.clamp(this.shields, 0, limits.maxShields);
    this.energy = this.clamp(this.energy, 0, limits.maxEnergy);
  }

  update(deltaSeconds, { level, resourceRules, shieldHeld }) {
    const drainPerSecond = resourceRules?.shieldDrainPerSecond
      ?? (level >= 2 ? this.config.levelTwoShieldDrainPerSecond : 0);
    if (drainPerSecond <= 0 || !shieldHeld || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      return this.getState();
    }

    this.energy = this.clamp(
      this.energy - drainPerSecond * deltaSeconds,
      0,
      this.getLimits().maxEnergy,
    );
    return this.getState();
  }

  canShield(levelOrRules) {
    const drainPerSecond = typeof levelOrRules === "number"
      ? levelOrRules >= 2 ? this.config.levelTwoShieldDrainPerSecond : 0
      : levelOrRules?.shieldDrainPerSecond ?? 0;
    return drainPerSecond <= 0 || this.energy > 0;
  }

  addEnergy(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return this.energy;
    this.energy = this.clamp(this.energy + amount, 0, this.getLimits().maxEnergy);
    return this.energy;
  }

  consumeShield() {
    if (this.shields <= 0) return false;
    this.shields = this.clamp(this.shields - 1, 0, this.getLimits().maxShields);
    return true;
  }

  addShield(amount = 1) {
    if (!Number.isFinite(amount) || amount <= 0) return this.shields;
    this.shields = this.clamp(this.shields + amount, 0, this.getLimits().maxShields);
    return this.shields;
  }

  getState() {
    const limits = this.getLimits();
    return {
      shields: this.shields,
      maxShields: limits.maxShields,
      energy: this.energy,
      maxEnergy: limits.maxEnergy,
    };
  }

  getLimits() {
    return {
      maxShields: Math.min(
        this.config.maxShieldCharges,
        this.resourceRules?.maxShields ?? this.config.maxShieldCharges,
      ),
      maxEnergy: Math.min(
        this.config.maxEnergy,
        this.resourceRules?.maxEnergy ?? this.config.maxEnergy,
      ),
    };
  }

  clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }
}