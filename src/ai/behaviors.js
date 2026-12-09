/**
 * Piezas de comportamiento de enemigos. Sin dependencias de Phaser: operan
 * sobre la API mínima del enemigo (ver Enemy.js) y se combinan con datos
 * (data/enemies/enemyTypes.js → patterns).
 *
 * API del enemigo usada acá:
 *   x, y, home{x,y}, range{minX,maxX}, speed, facing, onGround, buried,
 *   velocity{x,y} (lectura), setVelocity(x, y), setFacing(dir), setPose(pose),
 *   setBuried(bool), telegraph(ms, kind), spawnProjectile(kind, vx, vy), gravityY,
 *   lunge?(px)
 *
 * Poses que pide (Enemy.js las traduce a animaciones de cada especie):
 *   idle, move, telegraph, attack, attack-fall, recover, hidden, emerge
 *
 * ctx (cada frame): { target: {x, y} | null, dt (s) }
 *
 * MOVEMENTS[id](enemy, params) → { update(ctx) }
 * ATTACKS[id](enemy, params)   → { cooldown, canStart(ctx), start(ctx), update(ctx) → true al terminar }
 *
 * Regla de diseño: todo ataque telegrafía (pose + aviso visual) antes de
 * dañar y termina con una recuperación (ventana segura), para que la
 * dificultad venga de leer patrones, no de sorpresas.
 */

const sign = (v) => (v < 0 ? -1 : 1);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const near = (enemy, target, dx, dy) => target
  && Math.abs(target.x - enemy.x) <= dx && Math.abs(target.y - enemy.y) <= dy;

// ─── Movimientos ───────────────────────────────────────────────────────

/** Patrulla entre range.minX y range.maxX; `faceTarget` se acerca si te ve. */
function patrol(enemy, { faceTarget = false, sight = 90 } = {}) {
  return {
    update({ target }) {
      let dir = enemy.facing;
      if (enemy.x <= enemy.range.minX) dir = 1;
      else if (enemy.x >= enemy.range.maxX) dir = -1;
      else if (enemy.blockedAhead) dir = -dir;
      let speed = enemy.speed;
      if (faceTarget && near(enemy, target, sight, 40)) {
        const toward = sign(target.x - enemy.x);
        const inside = toward > 0 ? enemy.x < enemy.range.maxX : enemy.x > enemy.range.minX;
        dir = toward;
        speed = inside ? enemy.speed * 1.25 : 0;
      }
      enemy.setFacing(dir);
      enemy.setVelocity(dir * speed, enemy.velocity.y);
      enemy.setPose(speed ? 'move' : 'idle');
    },
  };
}

/** Vuelo de lado a lado con ondulación vertical. */
function fly(enemy, { bob = 6, bobHz = 0.8 } = {}) {
  let t = Math.random() * 10;
  return {
    update({ dt }) {
      t += dt;
      let dir = enemy.facing;
      if (enemy.x <= enemy.range.minX) dir = 1;
      else if (enemy.x >= enemy.range.maxX) dir = -1;
      enemy.setFacing(dir);
      const wantY = enemy.home.y + Math.sin(t * Math.PI * 2 * bobHz) * bob;
      enemy.setVelocity(dir * enemy.speed, clamp((wantY - enemy.y) * 6, -120, 120));
      enemy.setPose('move');
    },
  };
}

/** Ronda en círculo alrededor de su ancla; `chase` mueve el ancla hacia el jugador. */
function hover(enemy, { radius = 16, chase = 0, leash = 120, sight = 110 } = {}) {
  let angle = Math.random() * Math.PI * 2;
  const anchor = { x: enemy.home.x, y: enemy.home.y };
  return {
    update({ target, dt }) {
      angle += dt * 2.4;
      const hunting = chase > 0 && target
        && Math.hypot(target.x - enemy.home.x, target.y - enemy.home.y) <= leash
        && Math.hypot(target.x - enemy.x, target.y - enemy.y) <= sight;
      const goal = hunting ? { x: target.x, y: target.y - 10 } : enemy.home;
      const step = (hunting ? chase : enemy.speed) * dt;
      const d = Math.hypot(goal.x - anchor.x, goal.y - anchor.y);
      if (d > 1) {
        anchor.x += ((goal.x - anchor.x) / d) * Math.min(step, d);
        anchor.y += ((goal.y - anchor.y) / d) * Math.min(step, d);
      }
      const wantX = anchor.x + Math.cos(angle) * radius;
      const wantY = anchor.y + Math.sin(angle * 2) * radius * 0.35;
      enemy.setVelocity(clamp((wantX - enemy.x) * 5, -160, 160), clamp((wantY - enemy.y) * 5, -160, 160));
      enemy.setFacing(sign((target?.x ?? wantX) - enemy.x));
      enemy.setPose(hunting ? 'attack' : 'move');
    },
  };
}

/**
 * Topo: ciclo escondido → aviso en el suelo → emerge → asomado → se esconde.
 *  - escondido: inofensivo, no se lo puede pisar; con `follow` > 0 se acerca
 *    bajo tierra al jugador si está en `range`.
 *  - aviso (warnMs): montículo que tiembla + "!" — todavía inofensivo.
 *  - emerge: pose de salida; desde acá daña al contacto y se lo puede pisar.
 *  - asomado (upMs): si el jugador está cerca, picotazo (pose attack) y luego
 *    pose recover (ventana segura).
 */
function burrow(enemy, { hiddenMs = 1600, warnMs = 600, upMs = 1300, follow = 0, range = 120 } = {}) {
  let state = 'hidden';
  let timer = hiddenMs * (0.4 + Math.random() * 0.6);
  let struck = false;
  let strikeLeft = 0;
  enemy.setBuried(true);
  enemy.setPose('hidden');
  const go = (next, ms) => { state = next; timer = ms; };
  return {
    get state() { return state; },
    update({ target, dt }) {
      timer -= dt * 1000;
      if (state === 'hidden') {
        let vx = 0;
        if (follow > 0 && near(enemy, target, range, 48)) {
          const dir = sign(target.x - enemy.x);
          const inside = dir > 0 ? enemy.x < enemy.range.maxX : enemy.x > enemy.range.minX;
          vx = inside && Math.abs(target.x - enemy.x) > 4 ? dir * follow : 0;
        }
        enemy.setVelocity(vx, enemy.velocity.y);
        if (timer <= 0) {
          go('warn', warnMs);
          enemy.setVelocity(0, enemy.velocity.y);
          enemy.telegraph(warnMs, 'ground');
        }
      } else if (state === 'warn') {
        enemy.setVelocity(0, enemy.velocity.y);
        if (timer <= 0) {
          enemy.setBuried(false);
          enemy.setPose('emerge');
          struck = false;
          go('emerge', 260);
        }
      } else if (state === 'emerge') {
        if (timer <= 0) go('up', upMs);
      } else {
        enemy.setVelocity(0, enemy.velocity.y);
        if (target) enemy.setFacing(sign(target.x - enemy.x));
        if (!struck && near(enemy, target, 22, 20)) {
          struck = true;
          strikeLeft = 260;
          enemy.setPose('attack');
          enemy.lunge?.(4);
        } else if (struck) {
          strikeLeft -= dt * 1000;
          if (strikeLeft <= 0) enemy.setPose('recover');
        } else {
          enemy.setPose('idle');
        }
        if (timer <= 0) {
          enemy.setBuried(true);
          enemy.setPose('hidden');
          go('hidden', hiddenMs);
        }
      }
    },
  };
}

export const MOVEMENTS = Object.freeze({ patrol, fly, hover, burrow });

// ─── Ataques ───────────────────────────────────────────────────────────

/**
 * Base: AVISO (telegraphMs, pose telegraph) → ACCIÓN (pose attack) →
 * RECUPERACIÓN (recoverMs, pose recover: quieto, ventana para pisarlo).
 * Subclases por composición: `begin(ctx)` al terminar el aviso,
 * `act(ctx)` cada frame → true al terminar la acción.
 */
function makeAttack(enemy, params, { canStart, begin, act, telegraphKind = 'flash', attackPose = 'attack' }) {
  const stop = () => enemy.setVelocity(0, enemy.gravityY ? enemy.velocity.y : 0);
  const attack = {
    cooldown: params.cooldownMs * (0.5 + Math.random() * 0.5),
    phase: 'idle',
    timer: 0,
    canStart(ctx) {
      return attack.cooldown <= 0 && !enemy.buried && ctx.target && canStart(ctx);
    },
    start() {
      attack.phase = 'telegraph';
      attack.timer = params.telegraphMs;
      stop();
      enemy.setPose('telegraph');
      enemy.telegraph(params.telegraphMs, telegraphKind);
    },
    update(ctx) {
      if (attack.phase === 'telegraph') {
        attack.timer -= ctx.dt * 1000;
        stop();
        if (attack.timer <= 0) {
          attack.phase = 'act';
          enemy.setPose(attackPose);
          begin(ctx);
        }
        return false;
      }
      if (attack.phase === 'act') {
        if (act(ctx)) {
          attack.phase = 'recover';
          attack.timer = params.recoverMs ?? 400;
          enemy.setPose('recover');
        }
        return false;
      }
      if (attack.phase === 'recover') {
        attack.timer -= ctx.dt * 1000;
        if (enemy.gravityY) stop();
        else enemy.setVelocity(enemy.velocity.x * 0.85, enemy.velocity.y * 0.85);
        if (attack.timer <= 0) {
          attack.phase = 'idle';
          attack.cooldown = params.cooldownMs;
          return true;
        }
      }
      return false;
    },
    /** Interrumpido (p. ej. por un golpe): vuelve a reposo con su pausa. */
    cancel() {
      attack.phase = 'idle';
      attack.cooldown = params.cooldownMs;
    },
    tick(dt) {
      if (attack.phase === 'idle') attack.cooldown -= dt * 1000;
    },
  };
  return attack;
}

/** Saltito hacia el jugador (babosa veterana). */
function hop(enemy, params) {
  let airborne = false;
  return makeAttack(enemy, params, {
    telegraphKind: 'squash',
    canStart: ({ target }) => enemy.onGround && near(enemy, target, params.range, 40),
    begin: ({ target }) => {
      airborne = false;
      const dir = sign(target.x - enemy.x);
      enemy.setFacing(dir);
      enemy.setVelocity(dir * enemy.speed * 2, -params.jumpVelocity);
    },
    act: () => {
      if (!enemy.onGround) airborne = true;
      if (airborne && enemy.velocity.y > 0) enemy.setPose('attack-fall');
      if (airborne && enemy.onGround) {
        enemy.setVelocity(0, 0);
        enemy.telegraph(120, 'land');
        return true;
      }
      return false;
    },
  });
}

/** Salto en arco calculado para caer sobre el jugador (babosa élite). */
function leap(enemy, params) {
  let airborne = false;
  return makeAttack(enemy, params, {
    telegraphKind: 'squash',
    canStart: ({ target }) => enemy.onGround && near(enemy, target, params.range, 60),
    begin: ({ target }) => {
      airborne = false;
      const flight = (2 * params.jumpVelocity) / (enemy.gravityY || 1100);
      const vx = clamp((target.x - enemy.x) / flight, -190, 190);
      enemy.setFacing(sign(vx));
      enemy.setVelocity(vx, -params.jumpVelocity);
    },
    act: () => {
      if (!enemy.onGround) airborne = true;
      if (airborne && enemy.onGround) {
        enemy.setVelocity(0, 0);
        enemy.telegraph(120, 'land');
        return true;
      }
      return false;
    },
  });
}

/**
 * Picada hacia donde estaba el jugador y regreso a su altura (cuervo).
 * `chain: n` (cuervo veterano): n picadas seguidas; entre una y otra se
 * detiene y vuelve a avisar (nunca sin aviso).
 */
function swoop(enemy, params) {
  let goal = null;
  let returning = false;
  let elapsed = 0;
  let chainLeft = 0;
  let pause = 0;
  return makeAttack(enemy, params, {
    canStart: ({ target }) => target.y - enemy.y > 20 && Math.abs(target.x - enemy.x) <= params.range,
    begin: ({ target }) => {
      goal = { x: target.x, y: target.y - 4 };
      returning = false;
      elapsed = 0;
      chainLeft = (params.chain ?? 1) - 1;
      pause = 0;
    },
    act: ({ dt, target }) => {
      elapsed += dt;
      if (pause > 0) {
        pause -= dt * 1000;
        enemy.setVelocity(0, 0);
        if (pause <= 0) {
          goal = target ? { x: target.x, y: target.y - 4 } : goal;
          returning = false;
          elapsed = 0;
          enemy.setPose('attack');
        }
        return false;
      }
      if (!returning) {
        const dx = goal.x - enemy.x;
        const dy = goal.y - enemy.y;
        const d = Math.hypot(dx, dy);
        const speed = params.speed;
        enemy.setFacing(sign(dx));
        enemy.setVelocity((dx / (d || 1)) * speed, (dy / (d || 1)) * speed);
        if (d < 6 || elapsed > 1.1) {
          if (chainLeft > 0) {
            // Remonta un poco y avisa la segunda picada.
            chainLeft -= 1;
            pause = Math.max(300, params.telegraphMs * 0.8);
            enemy.setPose('telegraph');
            enemy.telegraph(pause, 'flash');
            enemy.setVelocity(0, -60);
          } else {
            returning = true;
          }
        }
        return false;
      }
      const dy = enemy.home.y - enemy.y;
      enemy.setVelocity(enemy.facing * params.speed * 0.3, sign(dy) * params.speed * 0.55);
      return Math.abs(dy) < 4 || elapsed > 3;
    },
  });
}

/** Suelta un proyectil hacia abajo cuando está encima del jugador (cuervo élite). */
function drop(enemy, params) {
  return makeAttack(enemy, params, {
    canStart: ({ target }) => target.y > enemy.y + 16 && Math.abs(target.x - enemy.x) <= params.range,
    begin: () => enemy.spawnProjectile(params.projectile, 0, 90 * params.projectileSpeed),
    act: () => true,
  });
}

/** Embestida en línea recta (abeja élite). */
function dart(enemy, params) {
  let left = 0;
  let pause = 0;
  let chainLeft = 0;
  let dir = { x: 0, y: 0 };
  const aim = (target) => {
    const dx = target.x - enemy.x;
    const dy = target.y - 6 - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    dir = { x: dx / d, y: dy / d };
    left = params.durationMs;
    enemy.setFacing(sign(dx));
  };
  return makeAttack(enemy, params, {
    telegraphKind: 'shake',
    canStart: ({ target }) => Math.hypot(target.x - enemy.x, target.y - enemy.y) <= params.range,
    begin: ({ target }) => {
      chainLeft = (params.chain ?? 1) - 1;
      pause = 0;
      aim(target);
    },
    act: ({ dt, target }) => {
      if (pause > 0) {
        // Entre cargas encadenadas: frena y vuelve a avisar (nunca sin aviso).
        pause -= dt * 1000;
        enemy.setVelocity(0, 0);
        if (pause <= 0 && target) { aim(target); enemy.setPose('attack'); }
        return false;
      }
      left -= dt * 1000;
      enemy.setVelocity(dir.x * params.speed, dir.y * params.speed);
      if (left > 0) return false;
      if (chainLeft > 0 && target) {
        chainLeft -= 1;
        pause = Math.max(260, params.telegraphMs * 0.7);
        enemy.setPose('telegraph');
        enemy.telegraph(pause, 'shake');
        return false;
      }
      return true;
    },
  });
}

/** Arroja un terrón en arco hacia el jugador (topo élite, minijefe). */
function throwClod(enemy, params) {
  return makeAttack(enemy, params, {
    canStart: ({ target }) => Math.abs(target.x - enemy.x) <= params.range && Math.abs(target.y - enemy.y) < 80,
    begin: ({ target }) => {
      const count = params.count ?? 1;
      const vy = 260 * params.projectileSpeed;
      const flight = (2 * vy) / (enemy.gravityY || 1100); // vuelve a la misma altura
      for (let i = 0; i < count; i++) {
        // Abanico: el primero apunta al jugador, los demás quedan cortos/largos.
        const spread = 1 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.22;
        const vx = clamp(((target.x - enemy.x) / flight) * spread, -220, 220);
        enemy.spawnProjectile(params.projectile, vx, -vy);
      }
    },
    act: () => true,
  });
}

/** Estocada corta hacia adelante (muñeco de paja): aviso, avance y pausa. */
function swipe(enemy, params) {
  let left = 0;
  return makeAttack(enemy, params, {
    canStart: ({ target }) => enemy.onGround && near(enemy, target, params.range, 18),
    begin: ({ target }) => {
      enemy.setFacing(sign(target.x - enemy.x));
      left = params.durationMs;
    },
    act: ({ dt }) => {
      left -= dt * 1000;
      enemy.setVelocity(enemy.facing * params.speed, enemy.velocity.y);
      if (left > 0 && !enemy.blockedAhead) return false;
      enemy.setVelocity(0, enemy.velocity.y);
      return true;
    },
  });
}

/**
 * Rueda girando hacia el jugador (engranaje viviente) hasta chocar o agotar
 * `durationMs`; al terminar queda aturdido (recover largo, se lo puede pisar).
 */
function roll(enemy, params) {
  let left = 0;
  return makeAttack(enemy, params, {
    telegraphKind: 'shake',
    canStart: ({ target }) => enemy.onGround && near(enemy, target, params.range, 24),
    begin: ({ target }) => {
      enemy.setFacing(sign(target.x - enemy.x));
      left = params.durationMs;
    },
    act: ({ dt }) => {
      left -= dt * 1000;
      const outside = enemy.facing > 0 ? enemy.x >= enemy.range.maxX : enemy.x <= enemy.range.minX;
      enemy.setVelocity(enemy.facing * params.speed, enemy.velocity.y);
      if (left > 0 && !enemy.blockedAhead && !outside) return false;
      enemy.setVelocity(0, enemy.velocity.y);
      enemy.dazed?.(params.recoverMs ?? 1000);
      return true;
    },
  });
}

/** Proyectil lento apuntado al jugador (espíritu del molino). */
function shoot(enemy, params) {
  return makeAttack(enemy, params, {
    canStart: ({ target }) => Math.hypot(target.x - enemy.x, target.y - enemy.y) <= params.range,
    begin: ({ target }) => {
      const dx = target.x - enemy.x;
      const dy = target.y - 6 - enemy.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = params.speed * params.projectileSpeed;
      enemy.setFacing(sign(dx));
      enemy.spawnProjectile(params.projectile, (dx / d) * speed, (dy / d) * speed);
    },
    act: () => true,
  });
}

/**
 * Golpe de área (gólem marea): se agacha con aviso largo y golpea el suelo;
 * una onda baja sale a los dos lados (se salta). Usa la onda del jefe.
 */
function quake(enemy, params) {
  return makeAttack(enemy, params, {
    telegraphKind: 'squash',
    canStart: ({ target }) => enemy.onGround && near(enemy, target, params.range, 40),
    begin: () => {
      enemy.setVelocity(0, enemy.velocity.y);
      enemy.manager?.spawnShockwave({ x: enemy.x, w: params.waveWidth, groundY: enemy.body.bottom, ms: params.waveMs, fx: params.fx });
      enemy.scene.cameras.main.shake(120, 0.004);
    },
    act: () => true,
  });
}

/**
 * Llamado (orbe náutico): tras el aviso invoca un `summonType` a su lado.
 * Nunca más de `max` invocaciones suyas vivas; si ya están, no ataca.
 */
function call(enemy, params) {
  enemy.calls = [];
  const alive = () => (enemy.calls = enemy.calls.filter((e) => e.alive && e.active)).length;
  return makeAttack(enemy, params, {
    telegraphKind: 'shake',
    canStart: ({ target }) => alive() < params.max && near(enemy, target, params.range, 90),
    begin: ({ target }) => {
      if (!enemy.manager || alive() >= params.max) return;
      const tile = 16;
      const dir = sign(target.x - enemy.x);
      const x = Math.floor((enemy.x + dir * 20) / tile);
      const y = Math.floor(enemy.y / tile);
      enemy.callCount = (enemy.callCount ?? 0) + 1;
      const r = enemy.range ?? { minX: enemy.x - 80, maxX: enemy.x + 80 };
      enemy.calls.push(enemy.manager.summon({
        id: `${enemy.enemyId}-call-${enemy.callCount}`, type: params.summonType, rank: 'normal', x, y,
        range: [Math.floor(r.minX / tile), Math.ceil(r.maxX / tile)],
      }));
    },
    act: () => true,
  });
}

export const ATTACKS = Object.freeze({ hop, leap, swoop, drop, dart, throw: throwClod, swipe, roll, shoot, quake, call });
