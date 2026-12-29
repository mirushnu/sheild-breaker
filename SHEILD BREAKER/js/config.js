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
  maxEnergy: 100,
  energyPerPerfectBlock: 20,
});

export const GAME_STATE_CONFIG = Object.freeze({
  startingScore: 0,
  startingWave: 1,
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