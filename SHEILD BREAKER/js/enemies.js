import { ARENA_CONFIG, ENEMY_CONFIG } from "./config.js";
import { circlesOverlap } from "./collision.js";

export class EnemySystem {
  constructor() {
    this.enemies = [];
    this.reset();
  }

  reset(now = performance.now(), archetypes = ["turret", "striker"], difficulty = {}) {
    this.enemies = archetypes
      .filter((type) => Object.hasOwn(ENEMY_CONFIG, type))
      .map((type, index) => {
        const config = {
          ...ENEMY_CONFIG[type],
          ...difficulty.enemyOverrides?.[type],
        };
        return this.createEnemy(
          type,
          config,
          now,
          type === "striker" ? Math.PI / 2 : index * Math.PI / 2,
        );
      });
  }

  update(now, player, fireBolt) {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;

      if (enemy.type === "striker") {
        const cycle = now / enemy.config.movementPeriodMs * Math.PI * 2 + enemy.phase;
        enemy.x = enemy.baseX + Math.sin(cycle) * enemy.config.movementAmplitude;
      }

      if (enemy.vulnerableUntil && now >= enemy.vulnerableUntil) {
        enemy.vulnerableUntil = 0;
        enemy.shields = enemy.maxShields;
      }

      enemy.targetX = player.x;
      enemy.targetY = player.y;
      if (now >= enemy.nextAttackAt) {
        this.fire(enemy, player, fireBolt, now);
        enemy.nextAttackAt = now + enemy.config.attackIntervalMs;
      }
      enemy.telegraphing = enemy.nextAttackAt - now <= enemy.config.telegraphMs;
    }
  }

  resolvePlayerProjectile(projectile, now) {
    if (projectile.owner !== "player" || projectile.resolved) return null;
    const enemy = this.enemies.find((candidate) =>
      candidate.alive && circlesOverlap(candidate, projectile),
    );
    if (!enemy) return null;

    projectile.resolved = true;
    if (enemy.vulnerableUntil > now) {
      enemy.health -= 1;
      if (enemy.health <= 0) {
        enemy.alive = false;
        return { result: "destroyed", enemy };
      }
      return { result: "damaged", enemy };
    }

    if (enemy.shields > 0) {
      enemy.shields -= 1;
      if (enemy.shields === 0) {
        enemy.vulnerableUntil = now + ENEMY_CONFIG.vulnerabilityMs;
        return { result: "shield-break", enemy };
      }
      return { result: "shield-hit", enemy };
    }

    return null;
  }

  createEnemy(type, config, now, phase) {
    const x = ARENA_CONFIG.width * config.xRatio;
    return {
      id: type,
      type,
      config,
      x,
      baseX: x,
      y: config.y,
      radius: config.radius,
      shields: config.shieldCharges,
      maxShields: config.shieldCharges,
      health: config.health,
      maxHealth: config.health,
      nextAttackAt: now + config.initialDelayMs,
      telegraphing: false,
      targetX: x,
      targetY: config.y,
      vulnerableUntil: 0,
      phase,
      alive: true,
    };
  }

  fire(enemy, player, fireBolt, now) {
    const origin = { x: enemy.x, y: enemy.y + enemy.radius };
    if (enemy.type === "turret") {
      fireBolt({
        ...origin,
        targetX: player.x,
        targetY: player.y,
        speed: enemy.config.projectileSpeed,
        now,
      });
      return;
    }

    const angle = Math.atan2(player.y - origin.y, player.x - origin.x);
    for (const offset of [-enemy.config.spreadRadians, 0, enemy.config.spreadRadians]) {
      fireBolt({
        ...origin,
        targetX: origin.x + Math.cos(angle + offset) * ARENA_CONFIG.width,
        targetY: origin.y + Math.sin(angle + offset) * ARENA_CONFIG.width,
        speed: enemy.config.projectileSpeed,
        now,
      });
    }
  }
}