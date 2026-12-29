import { RESOURCE_CONFIG } from "./config.js";

export const LEVEL_DEFINITIONS = Object.freeze({
  1: Object.freeze({
    number: 1,
    title: "Starter Run",
    guided: true,
    guidance: "Move with WASD or arrow keys. Tap Space or Shift just before a bolt to parry.",
    objective: "Learn to move, guard, and counter the turret.",
    enemyArchetypes: Object.freeze(["turret"]),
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