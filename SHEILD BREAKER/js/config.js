export const ARENA_CONFIG = Object.freeze({
  width: 960,
  height: 540,
});

export const SHIELD_TIMING_CONFIG = Object.freeze({
  perfectBlockWindowMs: 120,
  blockWindowMs: 300,
  cooldownMs: 750,
});

export const RESOURCE_CONFIG = Object.freeze({
  startingShieldCharges: 3,
  maxShieldCharges: 3,
  startingEnergy: 100,
  maxEnergy: 100,
  energyPerPerfectBlock: 20,
  energyPerRelay: 15,
  shieldChargesPerRelay: 1,
  levelTwoShieldDrainPerSecond: 28,
});

export const GAME_STATE_CONFIG = Object.freeze({
  startingScore: 0,
  startingWave: 1,
});

export const COUNTDOWN_CONFIG = Object.freeze({
  durationMs: 90000,
});

export const SCORING_CONFIG = Object.freeze({
  parryBasePoints: 100,
  blockBasePoints: 35,
  parryBonusPerTenSeconds: 10,
  blockBonusPerTenSeconds: 3,
  comboMultiplierStep: 0.25,
  maxComboMultiplier: 3,
});

export const COUNTER_CONFIG = Object.freeze({
  shockwaveRadius: 156,
  shockwaveDurationMs: 420,
  parryRecoilSpeed: 190,
  blockRecoilSpeed: 90,
  hitRecoilSpeed: 280,
});

export const PROJECTILE_CONFIG = Object.freeze({
  enemySpeed: 190,
  deflectedSpeedMultiplier: 1.35,
  lifetimeMs: 6000,
  maxCount: 48,
  boundsPadding: 32,
});

export const ENEMY_CONFIG = Object.freeze({
  vulnerabilityMs: 4400,
  turret: Object.freeze({
    xRatio: 0.24,
    y: 78,
    radius: 24,
    shieldCharges: 2,
    health: 1,
    initialDelayMs: 900,
    attackIntervalMs: 2300,
    telegraphMs: 800,
    projectileSpeed: 170,
  }),
  striker: Object.freeze({
    xRatio: 0.76,
    y: 132,
    radius: 20,
    shieldCharges: 1,
    health: 1,
    initialDelayMs: 1500,
    attackIntervalMs: 1750,
    telegraphMs: 550,
    projectileSpeed: 205,
    spreadRadians: 0.24,
    movementAmplitude: 48,
    movementPeriodMs: 1250,
  }),
});

export const EFFECT_CONFIG = Object.freeze({
  rippleDurationMs: 440,
  rippleRadius: 64,
  sparkDurationMs: 360,
  floatingTextDurationMs: 900,
  shakeDurationMs: 260,
});