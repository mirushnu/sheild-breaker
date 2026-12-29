import { ARENA_CONFIG, COUNTDOWN_CONFIG, COUNTER_CONFIG, GAME_STATE_CONFIG, RESOURCE_CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { CounterMechanic } from "./counter.js";
import { clampCircleToBounds } from "./collision.js";
import { ProjectileSystem } from "./projectile.js";
import { EnemySystem } from "./enemies.js";
import { SwitchSystem } from "./switches.js";
import { EffectSystem } from "./effect.js";
import { ResourceManager } from "./resources.js";
import { HudController } from "./hud.js";
import { getLevelDefinition } from "./level.js";
import { ScoringSystem } from "./scoring.js";

const startOverlay = document.querySelector("#start-overlay");
const levelUpOverlay = document.querySelector("#level-up-overlay");
const levelUpTitle = document.querySelector("#level-up-title");
const levelUpCopy = document.querySelector("#level-up-copy");
const loseOverlay = document.querySelector("#lose-overlay");
const loseTitle = document.querySelector("#lose-title");
const loseCopy = document.querySelector("#lose-copy");
const winOverlay = document.querySelector("#win-overlay");
const gameCanvas = document.querySelector("#game-canvas");
const context = gameCanvas.getContext("2d");
const gameStatus = document.querySelector("#game-status");
const levelGuidance = document.querySelector("#level-guidance");
const hud = new HudController({
  score: document.querySelector("#score-value"),
  level: document.querySelector("#wave-value"),
  timer: document.querySelector("#timer-value"),
  shields: document.querySelector("#shield-value"),
  energy: document.querySelector("#energy-value"),
  energyMeter: document.querySelector("#energy-meter"),
});
const counter = new CounterMechanic();
const scoring = new ScoringSystem();
const projectileSystem = new ProjectileSystem();
const enemySystem = new EnemySystem();
const switchSystem = new SwitchSystem();
const effects = new EffectSystem();
const resources = new ResourceManager();
const palette = {
  brass: getComputedStyle(gameCanvas).getPropertyValue("--brass").trim(),
  brassSoft: getComputedStyle(gameCanvas).getPropertyValue("--brass-soft").trim(),
  rust: getComputedStyle(gameCanvas).getPropertyValue("--rust").trim(),
  rustSoft: getComputedStyle(gameCanvas).getPropertyValue("--rust-soft").trim(),
  rustDark: getComputedStyle(gameCanvas).getPropertyValue("--rust-dark").trim(),
  sage: getComputedStyle(gameCanvas).getPropertyValue("--sage").trim(),
  sageDark: getComputedStyle(gameCanvas).getPropertyValue("--sage-dark").trim(),
  player: getComputedStyle(gameCanvas).getPropertyValue("--player").trim(),
  perfect: getComputedStyle(gameCanvas).getPropertyValue("--perfect").trim(),
  guard: getComputedStyle(gameCanvas).getPropertyValue("--guard").trim(),
  recoil: getComputedStyle(gameCanvas).getPropertyValue("--recoil").trim(),
  shockwave: getComputedStyle(gameCanvas).getPropertyValue("--shockwave").trim(),
};
const player = {
  x: ARENA_CONFIG.width / 2,
  y: ARENA_CONFIG.height - 58,
  radius: 16,
  velocityX: 0,
  velocityY: 0,
};
let inputManager;
let gameRunning = false;
let previousShieldHeld = false;
let currentWave = GAME_STATE_CONFIG.startingWave;
let previousFrameAt = performance.now();
let score = GAME_STATE_CONFIG.startingScore;
let statusUntil = 0;
let switchBonusAwarded = false;

function activeLevel() {
  return getLevelDefinition(currentWave);
}

gameCanvas.width = ARENA_CONFIG.width;
gameCanvas.height = ARENA_CONFIG.height;

function setStatus(message, now = performance.now(), duration = 1000) {
  gameStatus.textContent = message;
  statusUntil = now + duration;
}

function resetArena() {
  score = GAME_STATE_CONFIG.startingScore;
  currentWave = GAME_STATE_CONFIG.startingWave;
  resources.reset(activeLevel().resources);
  hud.reset({
    score,
    level: currentWave,
    resources: resources.getState(),
    countdownMs: COUNTDOWN_CONFIG.durationMs,
  });
  levelGuidance.textContent = activeLevel().guidance;
  loseTitle.textContent = "Run over";
  loseCopy.textContent = "Your run has ended.";
  levelUpOverlay.hidden = true;
  loseOverlay.hidden = true;
  winOverlay.hidden = true;
  startOverlay.hidden = false;
  gameRunning = false;
  projectileSystem.reset();
  enemySystem.reset(performance.now(), activeLevel().enemyArchetypes);
  switchSystem.setLevel(activeLevel());
  counter.reset();
  scoring.reset();
  effects.reset();
  player.x = ARENA_CONFIG.width / 2;
  player.y = ARENA_CONFIG.height - 58;
  player.velocityX = 0;
  player.velocityY = 0;
  previousShieldHeld = false;
  switchBonusAwarded = false;
  previousFrameAt = performance.now();
  statusUntil = 0;
  setStatus("Arena standby");
  inputManager.setEnabled(false);
}

function finishRun(title, message, now, outcome = "lose") {
  if (!gameRunning) return;
  gameRunning = false;
  hud.stopTimer(now);
  inputManager.setEnabled(false);
  startOverlay.hidden = true;
  levelUpOverlay.hidden = true;
  loseOverlay.hidden = outcome === "win";
  winOverlay.hidden = outcome !== "win";
  if (outcome === "win") {
    winTitle.textContent = title;
    winCopy.textContent = message;
    winOverlay.hidden = false;
  } else {
    loseTitle.textContent = title;
    loseCopy.textContent = message;
    loseOverlay.hidden = false;
  }
  gameStatus.textContent = title;
}

function restartRun() {
  resetArena();
  startArena();
}

function advanceToLevelTwo(now) {
  currentWave = 2;
  hud.setLevel(currentWave);
  const level = activeLevel();
  gameRunning = false;
  hud.stopTimer(now);
  inputManager.setEnabled(false);
  resources.setRules(level.resources);
  hud.setResources(resources.getState());
  enemySystem.reset(now, level.enemyArchetypes);
  switchSystem.setLevel(level);
  switchBonusAwarded = false;
  levelGuidance.textContent = level.guidance;
  levelUpTitle.textContent = level.title;
  levelUpCopy.textContent = level.objective;
  startOverlay.hidden = true;
  loseOverlay.hidden = true;
  winOverlay.hidden = true;
  levelUpOverlay.hidden = false;
  gameStatus.textContent = "Level up";
}

function handleSwitchActivation(arenaSwitch, now) {
  const resourceRules = activeLevel().resources;
  resources.addShield(resourceRules.shieldChargesPerRelay);
  resources.addEnergy(resourceRules.energyPerRelay);
  hud.setResources(resources.getState());
  score += 75;
  if (switchSystem.allActivated && !switchBonusAwarded) {
    score += 150;
    switchBonusAwarded = true;
  }
  hud.setScore(score);
  const relayName = arenaSwitch.id.replace("relay-", "").toUpperCase();
  effects.sparkBurst({ x: arenaSwitch.x, y: arenaSwitch.y, color: palette.brass, count: 10, now });
  effects.floatingHitText({
    x: arenaSwitch.x,
    y: arenaSwitch.y,
    text: "RELAY ACTIVE",
    color: palette.brass,
    now,
  });
  setStatus(
    switchSystem.allActivated
      ? "Level 2 relays synchronized"
      : `Relay ${relayName} active ${switchSystem.activatedCount}/${switchSystem.switches.length}`,
    now,
    1600,
  );
  checkLevelTwoVictory(now);
}

function checkLevelTwoVictory(now) {
  if (
    !gameRunning ||
    currentWave !== 2 ||
    !switchSystem.allActivated ||
    !enemySystem.enemies.every((enemy) => !enemy.alive)
  ) {
    return;
  }

  score += 500;
  hud.setScore(score);
  effects.sparkBurst({
    x: ARENA_CONFIG.width / 2,
    y: ARENA_CONFIG.height / 2,
    color: palette.perfect,
    count: 36,
    now,
  });
  effects.screenShake(7, 260, now);
  finishRun(
    "Arena secured",
    `All enemies down and relays active. Final score: ${String(score).padStart(6, "0")}.`,
    now,
    "win",
  );
}

function startArena() {
  startOverlay.hidden = true;
  levelUpOverlay.hidden = true;
  loseOverlay.hidden = true;
  winOverlay.hidden = true;
  gameRunning = true;
  const now = performance.now();
  enemySystem.reset(now, activeLevel().enemyArchetypes);
  hud.startTimer(now);
  inputManager.setEnabled(true);
  setStatus("Arena live");
}

function applyImpact(result, now) {
  player.velocityX += result.recoil.x;
  player.velocityY += result.recoil.y;

  if (result.result === "parry") {
    const counterScore = scoring.registerCounter("parry", hud.updateTimer(now));
    score += counterScore.points;
    resources.addEnergy(activeLevel().resources.energyPerPerfectBlock);
    hud.setResources(resources.getState());
    hud.setScore(score);
    effects.sparkBurst({ x: player.x, y: player.y, color: palette.perfect, count: 20, now });
    effects.screenShake(4, 150, now);
    effects.floatingHitText({
      x: player.x,
      y: player.y,
      text: `PARRY ${counterScore.multiplier.toFixed(2)}x +${counterScore.points}`,
      color: palette.perfect,
      now,
    });
    setStatus(`Parry combo ${counterScore.multiplier.toFixed(2)}x`, now);
  } else if (result.result === "block") {
    const counterScore = scoring.registerCounter("block", hud.updateTimer(now));
    score += counterScore.points;
    hud.setScore(score);
    effects.sparkBurst({ x: player.x, y: player.y, color: palette.brass, count: 9, now });
    effects.floatingHitText({
      x: player.x,
      y: player.y,
      text: `BLOCK ${counterScore.multiplier.toFixed(2)}x +${counterScore.points}`,
      color: palette.brass,
      now,
    });
    setStatus(`Block combo ${counterScore.multiplier.toFixed(2)}x`, now);
  } else {
    const brokenCombo = scoring.breakCombo();
    resources.consumeShield();
    hud.setResources(resources.getState());
    effects.sparkBurst({ x: player.x, y: player.y, color: palette.recoil, count: 16, now });
    effects.screenShake(9, 280, now);
    effects.floatingHitText({
      x: player.x,
      y: player.y,
      text: brokenCombo > 1 ? "COMBO LOST" : "SHIELD HIT",
      color: palette.recoil,
      now,
    });
    setStatus("Shield breached", now);
    if (resources.getState().shields === 0) {
      finishRun("Run over", "You ran out of shield charges.", now);
    }
  }
}

function applyEnemyImpact(result, now) {
  const enemyName = result.enemy.type === "turret" ? "Turret" : "Striker";
  const scoreByResult = {
    "shield-hit": 25,
    "shield-break": 100,
    damaged: 150,
    destroyed: 500,
  };
  score += scoreByResult[result.result];
  hud.setScore(score);
  const impactColor = result.result === "destroyed" ? palette.perfect : palette.brass;
  effects.sparkBurst({
    x: result.enemy.x,
    y: result.enemy.y,
    color: impactColor,
    count: result.result === "destroyed" ? 26 : 13,
    now,
  });
  effects.floatingHitText({
    x: result.enemy.x,
    y: result.enemy.y,
    text: result.result === "shield-break" ? "SHIELD BREAK" : result.result.toUpperCase(),
    color: impactColor,
    now,
  });
  if (result.result === "destroyed") effects.screenShake(7, 240, now);

  const statusByResult = {
    "shield-hit": `${enemyName} shield hit`,
    "shield-break": `${enemyName} exposed`,
    damaged: `${enemyName} damaged`,
    destroyed: `${enemyName} destroyed`,
  };
  setStatus(statusByResult[result.result], now);
  if (
    result.result === "destroyed" &&
    activeLevel().guided &&
    enemySystem.enemies.every((enemy) => !enemy.alive)
  ) {
    advanceToLevelTwo(now);
  }
  checkLevelTwoVictory(now);
}

function drawSwitches() {
  for (const arenaSwitch of switchSystem.switches) {
    const color = arenaSwitch.activated ? palette.brass : palette.sage;
    context.save();
    context.translate(arenaSwitch.x, arenaSwitch.y);
    context.rotate(Math.PI / 4);
    context.fillStyle = arenaSwitch.activated ? palette.brassSoft : "#9aa28218";
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.shadowColor = color;
    context.shadowBlur = arenaSwitch.activated ? 18 : 8;
    context.fillRect(-arenaSwitch.radius, -arenaSwitch.radius, arenaSwitch.radius * 2, arenaSwitch.radius * 2);
    context.strokeRect(-arenaSwitch.radius, -arenaSwitch.radius, arenaSwitch.radius * 2, arenaSwitch.radius * 2);
    context.rotate(-Math.PI / 4);
    context.fillStyle = color;
    context.fillRect(-5, -5, 10, 10);
    context.restore();
  }
}

function drawEnemies(now) {
  for (const enemy of enemySystem.enemies) {
    if (!enemy.alive) continue;

    const vulnerable = enemy.vulnerableUntil > now;
    const bodyColor = enemy.type === "turret" ? palette.sageDark : palette.rustDark;
    const accentColor = vulnerable ? palette.brass : palette.sage;
    if (enemy.telegraphing) {
      context.beginPath();
      context.moveTo(enemy.x, enemy.y + enemy.radius);
      context.lineTo(enemy.targetX, enemy.targetY);
      context.setLineDash([8, 8]);
      context.strokeStyle = palette.rust;
      context.globalAlpha = 0.68;
      context.lineWidth = 2;
      context.stroke();
      context.globalAlpha = 1;
      context.setLineDash([]);
      context.beginPath();
      context.arc(enemy.targetX, enemy.targetY, 7, 0, Math.PI * 2);
      context.strokeStyle = palette.rust;
      context.stroke();
    }

    context.save();
    context.translate(enemy.x, enemy.y);
    context.fillStyle = bodyColor;
    context.strokeStyle = accentColor;
    context.lineWidth = 2;
    if (enemy.type === "turret") {
      context.fillRect(-enemy.radius * 0.8, -enemy.radius * 0.65, enemy.radius * 1.6, enemy.radius * 1.3);
      context.strokeRect(-enemy.radius * 0.8, -enemy.radius * 0.65, enemy.radius * 1.6, enemy.radius * 1.3);
      context.fillRect(-5, enemy.radius * 0.25, 10, enemy.radius * 0.8);
    } else {
      context.beginPath();
      context.moveTo(0, -enemy.radius * 1.2);
      context.lineTo(enemy.radius, 0);
      context.lineTo(0, enemy.radius * 1.2);
      context.lineTo(-enemy.radius, 0);
      context.closePath();
      context.fill();
      context.stroke();
    }

    context.beginPath();
    context.arc(0, 0, enemy.radius + 8, 0, Math.PI * 2);
    context.strokeStyle = accentColor;
    context.globalAlpha = vulnerable ? 0.95 : 0.45 + enemy.shields * 0.18;
    context.lineWidth = vulnerable ? 3 : 2;
    context.stroke();
    context.globalAlpha = 1;

    const healthWidth = enemy.radius * 2;
    context.fillStyle = "#101820";
    context.fillRect(-healthWidth / 2, enemy.radius + 15, healthWidth, 4);
    context.fillStyle = vulnerable ? palette.brass : palette.rust;
    context.fillRect(
      -healthWidth / 2,
      enemy.radius + 15,
      healthWidth * (enemy.health / enemy.maxHealth),
      4,
    );
    context.restore();
  }
}

function drawArena(inputState, now, shockwaves) {
  context.clearRect(0, 0, ARENA_CONFIG.width, ARENA_CONFIG.height);
  const shake = effects.getShakeOffset(now);
  context.save();
  context.translate(shake.x, shake.y);
  drawSwitches();
  drawEnemies(now);

  for (const projectile of projectileSystem.projectiles) {
    const isPlayerBolt = projectile.owner === "player";
    const color = isPlayerBolt ? palette.brass : palette.rust;
    const speed = Math.hypot(projectile.velocityX, projectile.velocityY) || 1;
    context.beginPath();
    context.moveTo(
      projectile.x - (projectile.velocityX / speed) * 22,
      projectile.y - (projectile.velocityY / speed) * 22,
    );
    context.lineTo(projectile.x, projectile.y);
    context.strokeStyle = color;
    context.lineWidth = 4;
    context.shadowColor = color;
    context.shadowBlur = 14;
    context.stroke();
    context.shadowBlur = 0;
    context.beginPath();
    context.arc(projectile.x, projectile.y, projectile.radius + 5, 0, Math.PI * 2);
    context.fillStyle = isPlayerBolt ? palette.brassSoft : palette.rustSoft;
    context.fill();
    context.beginPath();
    context.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = 20;
    context.fill();
    context.shadowBlur = 0;
  }

  for (const shockwave of shockwaves) {
    const progress = (now - shockwave.startedAt) / COUNTER_CONFIG.shockwaveDurationMs;
    context.beginPath();
    context.arc(shockwave.x, shockwave.y, shockwave.radius, 0, Math.PI * 2);
    context.strokeStyle = palette.shockwave;
    context.globalAlpha = 1 - progress;
    context.lineWidth = 4 * (1 - progress) + 1;
    context.shadowColor = palette.shockwave;
    context.shadowBlur = 18;
    context.stroke();
    context.globalAlpha = 1;
    context.shadowBlur = 0;
  }

  const recoilSpeed = Math.hypot(player.velocityX, player.velocityY);
  if (recoilSpeed > 30) {
    context.beginPath();
    context.moveTo(player.x, player.y);
    context.lineTo(
      player.x - (player.velocityX / recoilSpeed) * 38,
      player.y - (player.velocityY / recoilSpeed) * 38,
    );
    context.strokeStyle = palette.recoil;
    context.lineWidth = 4;
    context.stroke();
  }

  context.save();
  context.translate(player.x, player.y);
  context.beginPath();
  context.moveTo(0, -player.radius);
  context.lineTo(player.radius * 0.8, player.radius * 0.75);
  context.lineTo(0, player.radius * 0.42);
  context.lineTo(-player.radius * 0.8, player.radius * 0.75);
  context.closePath();
  context.fillStyle = palette.player;
  context.shadowColor = palette.brass;
  context.shadowBlur = 22;
  context.fill();
  context.shadowBlur = 0;

  if (inputState.shieldHeld) {
    const shieldColor = inputState.counterPhase === "perfect"
      ? palette.perfect
      : inputState.counterPhase === "block" ? palette.brass : palette.guard;
    context.beginPath();
    context.arc(0, 0, player.radius + 13, 0, Math.PI * 2);
    context.strokeStyle = shieldColor;
    context.lineWidth = 3;
    context.shadowColor = shieldColor;
    context.shadowBlur = 16;
    context.stroke();
  }
  context.restore();
  effects.draw(context, now);
  context.restore();
}

function updateArena(now) {
  const delta = Math.min((now - previousFrameAt) / 1000, 0.05);
  previousFrameAt = now;
  const rawInputState = inputManager.getState(now);
  if (gameRunning) {
    const energyBeforeDrain = resources.getState().energy;
    const resourceRules = activeLevel().resources;
    resources.update(delta, {
      resourceRules,
      shieldHeld: rawInputState.shieldHeld,
    });
    if (resources.getState().energy !== energyBeforeDrain) {
      hud.setResources(resources.getState());
    }
  }
  const timeRemainingMs = hud.updateTimer(now);
  if (gameRunning && timeRemainingMs <= 0) {
    finishRun("Time expired", "The countdown reached zero. Start a new run to try again.", now);
  }
  const shieldAvailable = resources.canShield(activeLevel().resources);
  const inputState = {
    ...rawInputState,
    shieldHeld: rawInputState.shieldHeld && shieldAvailable,
    counterPhase: rawInputState.shieldHeld && !shieldAvailable ? "idle" : rawInputState.counterPhase,
  };
  if (inputState.shieldHeld && !previousShieldHeld) {
    effects.shieldRipple({
      x: player.x,
      y: player.y,
      color: inputState.counterPhase === "perfect" ? palette.perfect : palette.brass,
      now,
    });
  }
  previousShieldHeld = inputState.shieldHeld;

  if (gameRunning) {
    enemySystem.update(now, player, (bolt) => projectileSystem.spawnEnemyBolt(bolt));
    if (inputState.pointer.inside) {
      const targetX = inputState.pointer.x * ARENA_CONFIG.width;
      const targetY = inputState.pointer.y * ARENA_CONFIG.height;
      const follow = Math.min(1, delta * 7);
      player.x += (targetX - player.x) * follow;
      player.y += (targetY - player.y) * follow;
    } else {
      player.x += inputState.movement.x * 250 * delta;
      player.y += inputState.movement.y * 250 * delta;
    }

    player.x += player.velocityX * delta;
    player.y += player.velocityY * delta;
    player.velocityX *= Math.exp(-8 * delta);
    player.velocityY *= Math.exp(-8 * delta);
    Object.assign(player, clampCircleToBounds(player, {
      x: 0,
      y: 0,
      width: ARENA_CONFIG.width,
      height: ARENA_CONFIG.height,
    }));

    for (const arenaSwitch of switchSystem.activateByPlayer(player)) {
      handleSwitchActivation(arenaSwitch, now);
    }

    projectileSystem.update(delta, now);
    for (const projectile of projectileSystem.projectiles) {
      if (projectile.owner === "player") {
        const activatedSwitch = switchSystem.activateByProjectile(projectile);
        if (activatedSwitch) {
          handleSwitchActivation(activatedSwitch, now);
          continue;
        }
        const enemyHit = enemySystem.resolvePlayerProjectile(projectile, now);
        if (enemyHit) applyEnemyImpact(enemyHit, now);
        continue;
      }
      if (projectile.owner !== "enemy") continue;
      const impact = counter.resolveImpact({ player, attack: projectile, input: inputState, now });
      if (!impact) continue;

      applyImpact(impact, now);
      if (impact.result === "parry") {
        projectileSystem.deflect(projectile, {
          x: -projectile.velocityX,
          y: -projectile.velocityY,
        }, now);
      }
      if (!gameRunning) break;
    }
  }

  const shockwaves = counter.update(now, projectileSystem.projectiles);
  projectileSystem.cleanup(now);
  if (statusUntil && now >= statusUntil && gameRunning) {
    gameStatus.textContent = "Arena live";
    statusUntil = 0;
  }
  drawArena(inputState, now, shockwaves);
  requestAnimationFrame(updateArena);
}

inputManager = new InputManager({
  arena: gameCanvas,
  restartButton: document.querySelector("#restart-button"),
  onRestart: restartRun,
});

resetArena();
requestAnimationFrame(updateArena);

document.querySelector("#start-button").addEventListener("click", () => {
  startArena();
});
document.querySelector("#continue-level-button").addEventListener("click", () => {
  startArena();
});
document.querySelector("#restart-after-lose-button").addEventListener("click", restartRun);
document.querySelector("#restart-after-win-button").addEventListener("click", restartRun);