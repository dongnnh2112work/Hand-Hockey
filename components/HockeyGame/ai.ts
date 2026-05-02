import G from './gameState';
import Physics from './physics';

let targetY = 360;
let lastUpdate = 0;
let errorOffset = 0;
const REACT_DELAY = 80;

function reset() {
  targetY = G.cy;
  lastUpdate = 0;
  errorOffset = 0;
}

function predictPuckY(): number {
  const p = G.puck!;
  const { T } = G;
  const aiX = G.paddles![1].x;

  if (p.vx <= 0) {
    return G.cy + (Math.random() - 0.5) * 80;
  }

  const steps = (aiX - p.x) / Math.max(0.1, p.vx);
  let simY = p.y + p.vy * steps;

  const top = T.y, bot = T.y + T.h;
  const range = bot - top;
  simY = top + Math.abs(((simY - top) % (range * 2) + range * 2) % (range * 2) - range);

  return simY;
}

function update(now: number) {
  if (G.phase !== 'PLAYING' && G.phase !== 'SERVING') return;

  const pad = G.paddles![1];
  const { C, T, cy } = G;

  if (G.phase === 'SERVING' && G.possession === 1) {
    Physics.movePaddle(1, pad.x, cy);
    return;
  }

  if (now - lastUpdate > REACT_DELAY) {
    lastUpdate = now;
    const pred = predictPuckY();
    errorOffset = (Math.random() - 0.5) * 2 * C.aiErrorRange;
    targetY = pred + errorOffset;
    targetY = Math.max(T.y + pad.radius + 6, Math.min(T.y + T.h - pad.radius - 6, targetY));
  }

  const dy = targetY - pad.y;
  const targetX = T.x + T.w - 200;
  const dxMove  = targetX - pad.x;

  const stepY = Math.sign(dy) * Math.min(Math.abs(dy), C.aiSpeed);
  const stepX = Math.sign(dxMove) * Math.min(Math.abs(dxMove), C.aiSpeed * 0.5);

  Physics.movePaddle(1, pad.x + stepX, pad.y + stepY);
}

const AI = { update, reset };
export default AI;
