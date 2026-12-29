import { RESOURCE_CONFIG } from "./config.js";

export const TOTAL_LEVELS = 2;

export const LEVEL_DEFINITIONS = Object.freeze({
  1: Object.freeze({
    number: 1,
    title: "Starter Run",
    guided: true,
    guidance: "Move with WASD or arrow keys. Parry, block, or evade 10 turret shots to advance.",
    objective: "Learn to move, guard, and counter the turret.",
    enemyArchetypes: Object.freeze(["turret"]),
    survivedShotsToAdvance: 10,
    difficulty: Object.freeze({
      enemyOverrides: Object.freeze({
        turret: Object.freeze({ attackIntervalMs: 2050, projectileSpeed: 185 }),
      }),
    }),
    switchesEnabled: false,
    resources: Object.freeze({
      maxShields: RESOURCE_CONFIG.maxShieldCharges,
      maxEnergy: RESOURCE_CONFIG.maxEnergy,
      shieldDrainPerSecond: 0,
      energyPerPerfectBlock: RESOURCE_CONFIG.energyPerPerfectBlock,
      energyPerRelay: 0,
      shieldChargesPerRelay: 0,
    }),
  }),
  2: Object.freeze({
    number: 2,
    title: "Relay Run",
    guided: false,
    guidance: "Energy drains while shielding. Perfect counters restore energy; activate relays to refill resources.",
    objective: "Defeat both enemies and activate all three relays.",
    enemyArchetypes: Object.freeze(["turret", "striker"]),
    survivedShotsToAdvance: null,
    difficulty: Object.freeze({
      enemyOverrides: Object.freeze({
        turret: Object.freeze({ attackIntervalMs: 1650, telegraphMs: 580, projectileSpeed: 225 }),
        striker: Object.freeze({
          attackIntervalMs: 1325,
          telegraphMs: 420,
          projectileSpeed: 250,
          spreadRadians: 0.3,
          movementAmplitude: 64,
          movementPeriodMs: 950,
        }),
      }),
    }),
    switchesEnabled: true,
    resources: Object.freeze({
      maxShields: RESOURCE_CONFIG.maxShieldCharges,
      maxEnergy: RESOURCE_CONFIG.maxEnergy,
      shieldDrainPerSecond: RESOURCE_CONFIG.levelTwoShieldDrainPerSecond,
      energyPerPerfectBlock: RESOURCE_CONFIG.energyPerPerfectBlock,
      energyPerRelay: RESOURCE_CONFIG.energyPerRelay,
      shieldChargesPerRelay: RESOURCE_CONFIG.shieldChargesPerRelay,
    }),
  }),
});

export function getLevelDefinition(levelNumber) {
  return LEVEL_DEFINITIONS[levelNumber] ?? LEVEL_DEFINITIONS[1];
}

export class LevelProgression {
  constructor(startingLevel = 1) {
    this.reset(startingLevel);
  }

  reset(levelNumber = 1) {
    this.currentLevel = getLevelDefinition(levelNumber).number;
    this.survivedShots = 0;
  }

  recordSurvivedShot() {
    const level = getLevelDefinition(this.currentLevel);
    const target = level.survivedShotsToAdvance;
    if (target === null || target === undefined || this.currentLevel >= TOTAL_LEVELS) {
      return { advanced: false, level, survivedShots: this.survivedShots, target: null };
    }

    this.survivedShots = Math.min(target, this.survivedShots + 1);
    if (this.survivedShots < target) {
      return { advanced: false, level, survivedShots: this.survivedShots, target };
    }

    this.currentLevel += 1;
    return {
      advanced: true,
      level: getLevelDefinition(this.currentLevel),
      survivedShots: this.survivedShots,
      target,
    };
  }
}