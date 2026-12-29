import { ARENA_CONFIG } from "./config.js";
import { circlesOverlap } from "./collision.js";

const LEVEL_TWO_SWITCHES = [
  { id: "relay-west", xRatio: 0.2, yRatio: 0.52 },
  { id: "relay-east", xRatio: 0.8, yRatio: 0.52 },
  { id: "relay-core", xRatio: 0.5, yRatio: 0.76 },
];

export class SwitchSystem {
  constructor() {
    this.level = 1;
    this.switches = [];
  }

  setLevel(levelDefinition) {
    const switchesEnabled = typeof levelDefinition === "number"
      ? levelDefinition >= 2
      : levelDefinition.switchesEnabled;
    this.level = typeof levelDefinition === "number" ? levelDefinition : levelDefinition.number;
    this.switches = switchesEnabled
      ? LEVEL_TWO_SWITCHES.map((switchConfig) => ({
        ...switchConfig,
        x: ARENA_CONFIG.width * switchConfig.xRatio,
        y: ARENA_CONFIG.height * switchConfig.yRatio,
        radius: 22,
        activated: false,
      }))
      : [];
  }

  activateByPlayer(player) {
    const activated = [];
    for (const arenaSwitch of this.switches) {
      if (!arenaSwitch.activated && circlesOverlap(player, arenaSwitch)) {
        arenaSwitch.activated = true;
        activated.push(arenaSwitch);
      }
    }
    return activated;
  }

  activateByProjectile(projectile) {
    if (projectile.owner !== "player" || projectile.resolved) return null;
    const arenaSwitch = this.switches.find((candidate) =>
      !candidate.activated && circlesOverlap(candidate, projectile),
    );
    if (!arenaSwitch) return null;

    arenaSwitch.activated = true;
    projectile.resolved = true;
    return arenaSwitch;
  }

  get activatedCount() {
    return this.switches.filter((arenaSwitch) => arenaSwitch.activated).length;
  }

  get allActivated() {
    return this.switches.length > 0 && this.activatedCount === this.switches.length;
  }
}