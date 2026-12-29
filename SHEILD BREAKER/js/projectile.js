import { ARENA_CONFIG, PROJECTILE_CONFIG } from "./config.js";

export class ProjectileSystem {
  constructor({
    bounds = { x: 0, y: 0, width: ARENA_CONFIG.width, height: ARENA_CONFIG.height },
    maxCount = PROJECTILE_CONFIG.maxCount,
  } = {}) {
    this.bounds = { ...bounds };
    this.maxCount = maxCount;
    this.projectiles = [];
    this.nextId = 1;
  }

  spawnEnemyBolt({ x, y, targetX, targetY, speed = PROJECTILE_CONFIG.enemySpeed, radius = 12, now = performance.now() }) {
    this.cleanup(now);
    const deltaX = targetX - x;
    const deltaY = targetY - y;
    const distance = Math.hypot(deltaX, deltaY) || 1;
    const projectile = {
      id: this.nextId,
      x,
      y,
      radius,
      velocityX: (deltaX / distance) * speed,
      velocityY: (deltaY / distance) * speed,
      owner: "enemy",
      createdAt: now,
      expiresAt: now + PROJECTILE_CONFIG.lifetimeMs,
      resolved: false,
    };

    this.nextId += 1;
    this.projectiles.push(projectile);
    while (this.projectiles.length > this.maxCount) {
      const removed = this.projectiles.shift();
      removed.resolved = true;
    }
    return projectile;
  }

  update(deltaSeconds, now = performance.now(), onEnemyBoltEscaped = () => {}) {
    for (const projectile of this.projectiles) {
      if (projectile.resolved) continue;
      if (now >= projectile.expiresAt) {
        this.reportEnemyEscape(projectile, onEnemyBoltEscaped);
        projectile.resolved = true;
        continue;
      }

      projectile.x += projectile.velocityX * deltaSeconds;
      projectile.y += projectile.velocityY * deltaSeconds;
      if (this.isOutOfBounds(projectile)) {
        this.reportEnemyEscape(projectile, onEnemyBoltEscaped);
        projectile.resolved = true;
      }
    }

    this.cleanup(now);
    return this.projectiles;
  }

  deflect(projectile, vector, now = performance.now()) {
    if (!this.projectiles.includes(projectile) || projectile.resolved || projectile.owner !== "enemy") return null;

    const magnitude = Math.hypot(vector.x, vector.y);
    const directionX = magnitude ? vector.x / magnitude : -projectile.velocityX / (Math.hypot(projectile.velocityX, projectile.velocityY) || 1);
    const directionY = magnitude ? vector.y / magnitude : -projectile.velocityY / (Math.hypot(projectile.velocityX, projectile.velocityY) || 1);
    const currentSpeed = Math.hypot(projectile.velocityX, projectile.velocityY);
    const deflectedSpeed = currentSpeed * PROJECTILE_CONFIG.deflectedSpeedMultiplier;

    projectile.velocityX = directionX * deflectedSpeed;
    projectile.velocityY = directionY * deflectedSpeed;
    projectile.owner = "player";
    projectile.deflectedAt = now;
    projectile.expiresAt = now + PROJECTILE_CONFIG.lifetimeMs;

    return { x: projectile.velocityX, y: projectile.velocityY };
  }

  cleanup(now = performance.now()) {
    const previousCount = this.projectiles.length;
    this.projectiles = this.projectiles.filter((projectile) => {
      if (projectile.resolved || now >= projectile.expiresAt || this.isOutOfBounds(projectile)) {
        projectile.resolved = true;
        return false;
      }
      return true;
    });
    return previousCount - this.projectiles.length;
  }

  reset() {
    this.projectiles.length = 0;
    this.nextId = 1;
  }

  isOutOfBounds(projectile) {
    const padding = PROJECTILE_CONFIG.boundsPadding + projectile.radius;
    return (
      projectile.x < this.bounds.x - padding ||
      projectile.x > this.bounds.x + this.bounds.width + padding ||
      projectile.y < this.bounds.y - padding ||
      projectile.y > this.bounds.y + this.bounds.height + padding
    );
  }

  reportEnemyEscape(projectile, onEnemyBoltEscaped) {
    if (projectile.owner !== "enemy" || projectile.survivalReported) return;
    projectile.survivalReported = true;
    onEnemyBoltEscaped(projectile);
  }
}