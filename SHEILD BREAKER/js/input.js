import { SHIELD_TIMING_CONFIG } from "./config.js";

const MOVEMENT_KEYS = new Map([
  ["ArrowUp", "up"],
  ["KeyW", "up"],
  ["ArrowDown", "down"],
  ["KeyS", "down"],
  ["ArrowLeft", "left"],
  ["KeyA", "left"],
  ["ArrowRight", "right"],
  ["KeyD", "right"],
]);

const SHIELD_KEYS = new Set(["Space", "ShiftLeft", "ShiftRight"]);

export class InputManager {
  constructor({ arena, restartButton, onRestart = () => {} }) {
    this.arena = arena;
    this.restartButton = restartButton;
    this.onRestart = onRestart;
    this.enabled = false;
    this.keys = new Set();
    this.shieldInputs = new Set();
    this.counterStartedAt = null;
    this.pointer = { x: 0.5, y: 0.5, inside: false };

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
    this.handleRestart = this.handleRestart.bind(this);

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("pointerup", this.handlePointerUp);
    window.addEventListener("pointercancel", this.handlePointerUp);
    window.addEventListener("blur", this.handleBlur);
    this.arena.addEventListener("pointerdown", this.handlePointerDown);
    this.arena.addEventListener("pointermove", this.handlePointerMove);
    this.arena.addEventListener("pointerleave", this.handlePointerLeave);
    this.restartButton.addEventListener("click", this.handleRestart);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.clearInputs();
  }

  getState(now = performance.now()) {
    const horizontal = Number(this.keys.has("right")) - Number(this.keys.has("left"));
    const vertical = Number(this.keys.has("down")) - Number(this.keys.has("up"));
    const magnitude = Math.hypot(horizontal, vertical) || 1;
    const shieldHeld = this.enabled && this.shieldInputs.size > 0;
    const counterElapsedMs = shieldHeld
      ? Math.max(0, now - this.counterStartedAt)
      : null;
    let counterPhase = "idle";

    if (counterElapsedMs !== null) {
      if (counterElapsedMs <= SHIELD_TIMING_CONFIG.perfectBlockWindowMs) {
        counterPhase = "perfect";
      } else if (counterElapsedMs <= SHIELD_TIMING_CONFIG.blockWindowMs) {
        counterPhase = "block";
      } else {
        counterPhase = "guard";
      }
    }

    return {
      movement: this.enabled
        ? { x: horizontal / magnitude, y: vertical / magnitude }
        : { x: 0, y: 0 },
      pointer: { ...this.pointer },
      shieldHeld,
      counterPhase,
      counterElapsedMs,
    };
  }

  destroy() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("pointerup", this.handlePointerUp);
    window.removeEventListener("pointercancel", this.handlePointerUp);
    window.removeEventListener("blur", this.handleBlur);
    this.arena.removeEventListener("pointerdown", this.handlePointerDown);
    this.arena.removeEventListener("pointermove", this.handlePointerMove);
    this.arena.removeEventListener("pointerleave", this.handlePointerLeave);
    this.restartButton.removeEventListener("click", this.handleRestart);
    this.clearInputs();
  }

  handleKeyDown(event) {
    if (event.code === "KeyR" && !event.repeat) {
      this.handleRestart();
      return;
    }
    if (!this.enabled) return;

    const direction = MOVEMENT_KEYS.get(event.code);
    if (direction) {
      event.preventDefault();
      this.keys.add(direction);
    }
    if (SHIELD_KEYS.has(event.code)) {
      event.preventDefault();
      this.setShieldInput(event.code, true);
    }
  }

  handleKeyUp(event) {
    const direction = MOVEMENT_KEYS.get(event.code);
    if (direction) this.keys.delete(direction);
    if (SHIELD_KEYS.has(event.code)) this.setShieldInput(event.code, false);
  }

  handlePointerDown(event) {
    this.updatePointer(event);
    if (!this.enabled || event.button !== 0) return;
    event.preventDefault();
    this.setShieldInput("pointer", true);
  }

  handlePointerUp(event) {
    if (event.button === 0 || event.type === "pointercancel") {
      this.setShieldInput("pointer", false);
    }
  }

  handlePointerMove(event) {
    this.updatePointer(event);
  }

  handlePointerLeave() {
    this.pointer.inside = false;
  }

  handleBlur() {
    this.clearInputs();
  }

  handleRestart() {
    this.clearInputs();
    this.onRestart();
  }

  updatePointer(event) {
    const bounds = this.arena.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    this.pointer = {
      x: Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width)),
      y: Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height)),
      inside: true,
    };
  }

  setShieldInput(source, pressed) {
    if (!this.enabled && pressed) return;
    const wasHeld = this.shieldInputs.size > 0;
    if (pressed) {
      this.shieldInputs.add(source);
    } else {
      this.shieldInputs.delete(source);
    }

    const isHeld = this.shieldInputs.size > 0;
    if (!wasHeld && isHeld) this.counterStartedAt = performance.now();
    if (wasHeld && !isHeld) this.counterStartedAt = null;
  }

  clearInputs() {
    this.keys.clear();
    this.shieldInputs.clear();
    this.counterStartedAt = null;
  }
}