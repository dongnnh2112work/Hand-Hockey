import G from './gameState';

function movePaddle(padIdx: number, tx: number, ty: number) {
  const pad = G.paddles![padIdx];
  const { T, cx, C } = G;
  const r = pad.radius;
  const M = 6;

  pad.prevX = pad.x;
  pad.prevY = pad.y;

  let nx = Math.max(T.x + r + M, Math.min(T.x + T.w - r - M, tx));
  let ny = Math.max(T.y + r + M, Math.min(T.y + T.h - r - M, ty));

  if (padIdx === 0) nx = Math.min(cx - r - M, nx);
  else              nx = Math.max(cx + r + M, nx);

  pad.x = nx;
  pad.y = ny;
  pad.vx = pad.x - pad.prevX;
  pad.vy = pad.y - pad.prevY;
}

function updatePuck(): string | null {
  const puck = G.puck!;
  const { T, C } = G;
  const { goalTop, goalBottom } = G;
  const r = puck.radius;

  puck.trail.push({ x: puck.x, y: puck.y });
  if (puck.trail.length > 20) puck.trail.shift();

  puck.x += puck.vx;
  puck.y += puck.vy;

  puck.vx *= C.puckFriction;
  puck.vy *= C.puckFriction;

  const spd = Math.hypot(puck.vx, puck.vy);
  if (spd > C.maxPuckSpeed) {
    puck.vx = (puck.vx / spd) * C.maxPuckSpeed;
    puck.vy = (puck.vy / spd) * C.maxPuckSpeed;
  }

  if (puck.y - r < T.y) {
    puck.y = T.y + r;
    puck.vy = Math.abs(puck.vy) * C.wallRestitution;
    return 'wall';
  }
  if (puck.y + r > T.y + T.h) {
    puck.y = T.y + T.h - r;
    puck.vy = -Math.abs(puck.vy) * C.wallRestitution;
    return 'wall';
  }

  if (puck.x - r < T.x) {
    if (puck.y >= goalTop && puck.y <= goalBottom) {
      if (puck.x + r < T.x - 4) return 'goal:1';
    } else {
      puck.x = T.x + r;
      puck.vx = Math.abs(puck.vx) * C.wallRestitution;
      return 'wall';
    }
  }

  if (puck.x + r > T.x + T.w) {
    if (puck.y >= goalTop && puck.y <= goalBottom) {
      if (puck.x - r > T.x + T.w + 4) return 'goal:0';
    } else {
      puck.x = T.x + T.w - r;
      puck.vx = -Math.abs(puck.vx) * C.wallRestitution;
      return 'wall';
    }
  }

  for (let i = 0; i < G.paddles!.length; i++) {
    const pad = G.paddles![i];
    const dx = puck.x - pad.x;
    const dy = puck.y - pad.y;
    const dist = Math.hypot(dx, dy);
    const minD = r + pad.radius;

    if (dist < minD && dist > 0.01) {
      const nx = dx / dist;
      const ny = dy / dist;
      puck.x = pad.x + nx * (minD + 0.5);
      puck.y = pad.y + ny * (minD + 0.5);

      const relVx = puck.vx - pad.vx;
      const relVy = puck.vy - pad.vy;
      const dot = relVx * nx + relVy * ny;

      if (dot < 0) {
        const restitution = 0.88;
        const impulse = -(1 + restitution) * dot;
        puck.vx += impulse * nx + pad.vx * 0.55;
        puck.vy += impulse * ny + pad.vy * 0.55;

        const s2 = Math.hypot(puck.vx, puck.vy);
        if (s2 > C.maxPuckSpeed) {
          puck.vx = (puck.vx / s2) * C.maxPuckSpeed;
          puck.vy = (puck.vy / s2) * C.maxPuckSpeed;
        }
        puck.lastTouch = i;
        return 'hit';
      }
    }
  }

  return null;
}

function puckSide(): number {
  return G.puck!.x < G.cx ? 0 : 1;
}

const Physics = { movePaddle, updatePuck, puckSide };
export default Physics;
