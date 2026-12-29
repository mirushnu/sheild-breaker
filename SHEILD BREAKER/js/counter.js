import { COUNTER_CONFIG } from "./config.js";
import { circlesOverlap } from "./collision.js";

export class CounterMechanic {
  constructor() {
    this.shockwaves = [];
  }

  resolveImpact({ player, attack, input, now = performance.now() }) {
    if (attack.resolved || !circlesOverlap(player, attack)) return null;

    const result = input.shieldHeld
      ? input.counterPhase === "perfect" ? "parry" : "block"
      : "hit";
    if (result !== "parry") attack.resolved = true;
    const distance = Math.hypot(player.x - attack.x, player.y - attack.y) || 1;
    const recoilSpeed = result === "parry"
      ? COUNTER_CONFIG.parryRecoilSpeed
      : result === "block"
        ? COUNTER_CONFIG.blockRecoilSpeed
        : COUNTER_CONFIG.hitRecoilSpeed;
    const recoil = {
      x: ((player.x - attack.x) / distance) * recoilSpeed,
      y: ((player.y - attack.y) / distance) * recoilSpeed,
    };

    if (result === "parry") {
      this.shockwaves.push({
        x: player.x,
        y: player.y,
        startedAt: now,
        radius: 0,
      });
    }

    return { result, recoil };
  }

  update(now, attacks, onEnemyBoltCleared = () => {}) {
    this.shockwaves = this.shockwaves.filter((shockwave) => {
      const progress = (now - shockwave.startedAt) / COUNTER_CONFIG.shockwaveDurationMs;
      if (progress >= 1) return false;

      shockwave.radius = COUNTER_CONFIG.shockwaveRadius * Math.max(0, progress);
      for (const attack of attacks) {
        if (!attack.resolved && (attack.owner ?? "enemy") === "enemy" && circlesOverlap(shockwave, attack)) {
          attack.resolved = true;
          onEnemyBoltCleared(attack);
        }
      }
      return true;
    });

    return this.shockwaves;
  }

  reset() {
    this.shockwaves = [];
  }
}