import { EFFECT_CONFIG } from "./config.js";

export class EffectSystem {
  constructor() {
    this.reset();
  }

  shieldRipple({ x, y, radius = EFFECT_CONFIG.rippleRadius, color, now = performance.now() }) {
    this.ripples.push({ x, y, radius, color, startedAt: now });
  }

  sparkBurst({ x, y, color, count = 12, now = performance.now() }) {
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + (Math.random() - 0.5) * 0.32;
      const speed = 55 + Math.random() * 145;
      this.sparks.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        size: 1.5 + Math.random() * 2.5,
        color,
        startedAt: now,
      });
    }
  }

  screenShake(intensity, duration = EFFECT_CONFIG.shakeDurationMs, now = performance.now()) {
    if (now >= this.shakeUntil || intensity >= this.shakeIntensity) {
      this.shakeStartedAt = now;
      this.shakeIntensity = intensity;
    }
    this.shakeUntil = Math.max(this.shakeUntil, now + duration);
  }

  floatingHitText({ x, y, text, color, now = performance.now() }) {
    this.labels.push({ x, y, text, color, startedAt: now });
  }

  update(now = performance.now()) {
    this.ripples = this.ripples.filter(
      (ripple) => now - ripple.startedAt < EFFECT_CONFIG.rippleDurationMs,
    );
    this.sparks = this.sparks.filter(
      (spark) => now - spark.startedAt < EFFECT_CONFIG.sparkDurationMs,
    );
    this.labels = this.labels.filter(
      (label) => now - label.startedAt < EFFECT_CONFIG.floatingTextDurationMs,
    );
  }

  getShakeOffset(now = performance.now()) {
    if (now >= this.shakeUntil || !this.shakeIntensity) return { x: 0, y: 0 };

    const progress = (now - this.shakeStartedAt) / (this.shakeUntil - this.shakeStartedAt || 1);
    const amplitude = this.shakeIntensity * Math.max(0, 1 - progress);
    const tick = Math.floor(now / 24);
    return {
      x: Math.sin(tick * 12.9898) * amplitude,
      y: Math.cos(tick * 7.233) * amplitude,
    };
  }

  draw(context, now = performance.now()) {
    this.update(now);

    for (const ripple of this.ripples) {
      const progress = Math.max(0, (now - ripple.startedAt) / EFFECT_CONFIG.rippleDurationMs);
      context.save();
      context.globalAlpha = 1 - progress;
      context.strokeStyle = ripple.color;
      context.lineWidth = 3 * (1 - progress) + 1;
      context.shadowColor = ripple.color;
      context.shadowBlur = 14;
      context.beginPath();
      context.arc(ripple.x, ripple.y, ripple.radius * progress, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }

    for (const spark of this.sparks) {
      const age = Math.max(0, now - spark.startedAt);
      const progress = age / EFFECT_CONFIG.sparkDurationMs;
      const drag = Math.exp(-4 * age / 1000);
      context.save();
      context.globalAlpha = 1 - progress;
      context.fillStyle = spark.color;
      context.shadowColor = spark.color;
      context.shadowBlur = 10;
      context.beginPath();
      context.arc(
        spark.x + spark.velocityX * age / 1000 * drag,
        spark.y + spark.velocityY * age / 1000 * drag,
        spark.size * (1 - progress * 0.45),
        0,
        Math.PI * 2,
      );
      context.fill();
      context.restore();
    }

    for (const label of this.labels) {
      const progress = Math.max(0, (now - label.startedAt) / EFFECT_CONFIG.floatingTextDurationMs);
      context.save();
      context.globalAlpha = Math.min(1, (1 - progress) * 2.5);
      context.fillStyle = label.color;
      context.font = "700 14px Rockwell, Georgia, serif";
      context.textAlign = "center";
      context.shadowColor = "#151610";
      context.shadowBlur = 5;
      context.fillText(label.text, label.x, label.y - 22 - progress * 28);
      context.restore();
    }
  }

  reset() {
    this.ripples = [];
    this.sparks = [];
    this.labels = [];
    this.shakeStartedAt = 0;
    this.shakeUntil = 0;
    this.shakeIntensity = 0;
  }
}