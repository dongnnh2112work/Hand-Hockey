import G, { Landmark } from './gameState';

const W = 1280, H = 720;

function glow(ctx: CanvasRenderingContext2D, color: string, blur: number) {
  ctx.shadowColor = color;
  ctx.shadowBlur  = blur;
}
function noGlow(ctx: CanvasRenderingContext2D) { ctx.shadowBlur = 0; }

function drawTable(ctx: CanvasRenderingContext2D) {
  const { T, cx, cy, goalTop, goalBottom, GOAL_H, GOAL_DEPTH } = G;

  if (G.cameraBg && G.videoEl && G.videoEl.readyState >= 2) {
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(G.videoEl, 0, 0, W, H);
    ctx.restore();
    ctx.fillStyle = 'rgba(2, 4, 18, 0.52)';
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = '#05050f';
    ctx.fillRect(0, 0, W, H);
  }

  ctx.strokeStyle = 'rgba(0,200,255,0.07)';
  ctx.lineWidth = 1;
  const GRID = 80;
  for (let x = T.x; x <= T.x + T.w; x += GRID) {
    ctx.beginPath(); ctx.moveTo(x, T.y); ctx.lineTo(x, T.y + T.h); ctx.stroke();
  }
  for (let y = T.y; y <= T.y + T.h; y += GRID) {
    ctx.beginPath(); ctx.moveTo(T.x, y); ctx.lineTo(T.x + T.w, y); ctx.stroke();
  }

  glow(ctx, '#00e5ff', 18);
  ctx.strokeStyle = '#00ccee';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(T.x, T.y); ctx.lineTo(T.x + T.w, T.y);
  ctx.moveTo(T.x + T.w, T.y); ctx.lineTo(T.x + T.w, goalTop);
  ctx.moveTo(T.x + T.w, goalBottom); ctx.lineTo(T.x + T.w, T.y + T.h);
  ctx.moveTo(T.x + T.w, T.y + T.h); ctx.lineTo(T.x, T.y + T.h);
  ctx.moveTo(T.x, T.y + T.h); ctx.lineTo(T.x, goalBottom);
  ctx.moveTo(T.x, goalTop); ctx.lineTo(T.x, T.y);
  ctx.stroke();
  noGlow(ctx);

  glow(ctx, '#00ffff', 14);
  ctx.strokeStyle = 'rgba(0,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.beginPath(); ctx.moveTo(cx, T.y + 8); ctx.lineTo(cx, T.y + T.h - 8); ctx.stroke();
  ctx.setLineDash([]);
  noGlow(ctx);

  glow(ctx, '#00ffff', 10);
  ctx.strokeStyle = 'rgba(0,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 80, 0, Math.PI * 2); ctx.stroke();
  noGlow(ctx);

  glow(ctx, '#00ffff', 16);
  ctx.fillStyle = '#00ffff';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  noGlow(ctx);

  drawGoal(ctx, T.x - GOAL_DEPTH, goalTop, GOAL_DEPTH, GOAL_H, '#00e5ff', 'left');
  drawGoal(ctx, T.x + T.w,        goalTop, GOAL_DEPTH, GOAL_H, '#ff2d87', 'right');
}

function drawGoal(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, side: 'left' | 'right') {
  ctx.fillStyle = `${color}18`;
  ctx.fillRect(x, y, w, h);

  glow(ctx, color, 20);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (side === 'left') {
    ctx.moveTo(x + w, y); ctx.lineTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h);
  } else {
    ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h);
  }
  ctx.stroke();
  noGlow(ctx);

  ctx.fillStyle = `${color}80`;
  ctx.font = 'bold 11px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText(side === 'left' ? 'P1' : 'P2', x + w / 2, y + h / 2 + 4);
}

function drawPuck(ctx: CanvasRenderingContext2D) {
  const p = G.puck!;

  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    const frac = i / p.trail.length;
    const alpha = frac * 0.45;
    const rad   = p.radius * frac * 0.75;
    ctx.beginPath();
    ctx.arc(t.x, t.y, Math.max(1, rad), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(200,230,255,${alpha})`;
    ctx.fill();
  }

  glow(ctx, '#ffffff', 28);
  ctx.strokeStyle = 'rgba(180,230,255,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 4, 0, Math.PI * 2); ctx.stroke();

  glow(ctx, '#ffffff', 16);
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
  noGlow(ctx);
}

function drawPaddle(ctx: CanvasRenderingContext2D, pad: { x: number; y: number; radius: number; color: string }, idx: number) {
  const color = pad.color;

  glow(ctx, color, 22);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(pad.x, pad.y, pad.radius + 6, 0, Math.PI * 2); ctx.stroke();

  glow(ctx, color, 10);
  ctx.strokeStyle = `${color}90`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(pad.x, pad.y, pad.radius - 8, 0, Math.PI * 2); ctx.stroke();

  glow(ctx, color, 14);
  const grad = ctx.createRadialGradient(pad.x, pad.y, 2, pad.x, pad.y, pad.radius);
  grad.addColorStop(0, `${color}55`);
  grad.addColorStop(1, `${color}22`);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(pad.x, pad.y, pad.radius, 0, Math.PI * 2); ctx.fill();

  glow(ctx, color, 20);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(pad.x, pad.y, 5, 0, Math.PI * 2); ctx.fill();
  noGlow(ctx);

  ctx.fillStyle = `${color}cc`;
  ctx.font = 'bold 11px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText(`P${idx + 1}`, pad.x, pad.y + pad.radius + 18);
}

function drawHUD(ctx: CanvasRenderingContext2D) {
  const { score, shotClock, SHOT_CLOCK_DURATION, phase } = G;

  ctx.textAlign = 'center';
  glow(ctx, '#00e5ff', 16);
  ctx.fillStyle = '#00e5ff';
  ctx.font = 'bold 64px Courier New';
  ctx.fillText(String(score[0]), W / 2 - 80, 44);
  noGlow(ctx);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = 'bold 50px Courier New';
  ctx.fillText(':', W / 2, 42);
  glow(ctx, '#ff2d87', 16);
  ctx.fillStyle = '#ff2d87';
  ctx.font = 'bold 64px Courier New';
  ctx.fillText(String(score[1]), W / 2 + 80, 44);
  noGlow(ctx);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.font = '11px Courier New';
  ctx.fillText(`FIRST TO ${G.WIN_SCORE}`, W / 2, 56);

  if (shotClock.active) {
    const ratio = Math.max(0, shotClock.timeLeft / SHOT_CLOCK_DURATION);
    const barW = 200, barH = 6;
    const bx = W / 2 - barW / 2, by = 62;
    const fill = ratio * barW;
    const barColor = ratio < 0.35 ? '#ff4040' : '#00e5ff';

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(bx, by, barW, barH);

    glow(ctx, barColor, 8);
    ctx.fillStyle = barColor;
    ctx.fillRect(bx, by, fill, barH);
    noGlow(ctx);

    if (shotClock.timeLeft < 3000) {
      const sec = Math.ceil(shotClock.timeLeft / 1000);
      glow(ctx, '#ff4040', 14);
      ctx.fillStyle = '#ff4040';
      ctx.font = 'bold 14px Courier New';
      ctx.fillText(`${sec}s`, W / 2, 90);
      noGlow(ctx);
    }
  }

  if (phase === 'SERVING' && G.serveTimer > 0) {
    const ratio = 1 - Math.min(1, G.serveTimer / G.SERVE_DELAY);
    const barW = 160, barH = 5;
    const bx = W / 2 - barW / 2, by = 72;
    glow(ctx, '#ffffff', 6);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = '#ffffffaa';
    ctx.fillRect(bx, by, ratio * barW, barH);
    noGlow(ctx);
  }
}

const HAND_CONNECTIONS: [number, number][] = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [0,9],[9,10],[10,11],[11,12],
  [0,13],[13,14],[14,15],[15,16],
  [0,17],[17,18],[18,19],[19,20],
  [5,9],[9,13],[13,17],
];

function _handColor(landmarks: Landmark[]): string {
  const mirroredX = 1 - landmarks[0].x;
  return mirroredX < 0.5 ? '#00e5ff' : '#ff2d87';
}

function _drawHandSkeleton(ctx: CanvasRenderingContext2D, landmarks: Landmark[], ox: number, oy: number, pw: number, ph: number, color: string) {
  ctx.strokeStyle = `${color}90`;
  ctx.lineWidth = 1.5;
  HAND_CONNECTIONS.forEach(([a, b]) => {
    const la = landmarks[a], lb = landmarks[b];
    const ax = ox + (1 - la.x) * pw, ay = oy + la.y * ph;
    const bx = ox + (1 - lb.x) * pw, by = oy + lb.y * ph;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  });
  [0, 5, 9, 13, 17, 4, 8, 12, 16, 20].forEach(i => {
    const l = landmarks[i];
    const lx = ox + (1 - l.x) * pw, ly = oy + l.y * ph;
    glow(ctx, color, 5);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(lx, ly, 2.5, 0, Math.PI * 2); ctx.fill();
  });
  noGlow(ctx);
}

function drawPiP(ctx: CanvasRenderingContext2D) {
  const video = G.videoEl;
  if (!video || video.readyState < 2) return;

  const pw = 240, ph = 135;
  const px = W - pw - 18, py = H - ph - 18;

  ctx.save();
  ctx.translate(px + pw, py);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, pw, ph);
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
  ctx.setLineDash([]);

  G.rawHands.forEach((landmarks, hIdx) => {
    if (!landmarks) return;
    const color = _handColor(landmarks);
    _drawHandSkeleton(ctx, landmarks, px, py, pw, ph, color);
  });

  ctx.font = 'bold 9px Courier New';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00e5ffcc';
  ctx.fillText('P1', px + pw * 0.75, py + 14);
  ctx.fillStyle = '#ff2d87cc';
  ctx.fillText('P2', px + pw * 0.25, py + 14);

  glow(ctx, '#00e5ff', 10);
  ctx.strokeStyle = '#00ccee';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);
  noGlow(ctx);

  ctx.fillStyle = 'rgba(0,229,255,0.5)';
  ctx.font = '9px Courier New';
  ctx.textAlign = 'left';
  ctx.fillText('CAM', px + 5, py + ph - 5);
}

function drawHandWarning(ctx: CanvasRenderingContext2D) {
  const { mode, phase, handPositions } = G;
  if (phase !== 'PLAYING' && phase !== 'SERVING') return;

  const warnings: { txt: string; color: string; x: number }[] = [];
  if (!handPositions[0]) warnings.push({ txt: 'P1: NO HAND', color: '#00e5ff', x: W * 0.25 });
  if (mode === 'duo' && !handPositions[1]) warnings.push({ txt: 'P2: NO HAND', color: '#ff2d87', x: W * 0.75 });

  warnings.forEach(w => {
    glow(ctx, w.color, 10);
    ctx.fillStyle = `${w.color}cc`;
    ctx.font = 'bold 13px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText(w.txt, w.x, H - 28);
  });
  noGlow(ctx);
}

function draw() {
  const ctx = G.ctx!;
  ctx.clearRect(0, 0, W, H);
  drawTable(ctx);
  drawPuck(ctx);
  G.paddles!.forEach((p, i) => drawPaddle(ctx, p, i));
  drawHUD(ctx);
  drawPiP(ctx);
  drawHandWarning(ctx);
}

function drawSetupPreview(landmarks: Landmark[][] | null) {
  const sc = G.setupCanvas;
  if (!sc) return;
  const ctx = sc.getContext('2d')!;
  const video = G.videoEl;

  ctx.clearRect(0, 0, sc.width, sc.height);

  if (video && video.readyState >= 2) {
    ctx.drawImage(video, 0, 0, sc.width, sc.height);
  } else {
    ctx.fillStyle = '#0a0a18';
    ctx.fillRect(0, 0, sc.width, sc.height);
  }

  if (landmarks) {
    landmarks.forEach(lm => {
      const color = (1 - lm[0].x) < 0.5 ? '#00e5ff' : '#ff2d87';
      _drawHandSkeleton(ctx, lm, 0, 0, sc.width, sc.height, color);
    });
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(sc.width / 2, 0); ctx.lineTo(sc.width / 2, sc.height);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = 'bold 16px Courier New';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00e5ffcc'; ctx.fillText('P1 ZONE', sc.width * 0.75, 28);
  ctx.fillStyle = '#ff2d87cc'; ctx.fillText('P2 ZONE', sc.width * 0.25, 28);
}

const Renderer = { draw, drawSetupPreview };
export default Renderer;
