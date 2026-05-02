'use client';

import { useEffect, useRef } from 'react';
import styles from './HockeyGame.module.css';

const MEDIAPIPE_SCRIPTS = [
  'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
  'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
  'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js',
];

function loadScriptsSequentially(urls: string[]): Promise<void> {
  return urls.reduce((chain, src) => {
    return chain.then(
      () =>
        new Promise<void>((resolve, reject) => {
          if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
          const s = document.createElement('script');
          s.src = src;
          s.crossOrigin = 'anonymous';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error(`Failed to load ${src}`));
          document.head.appendChild(s);
        })
    );
  }, Promise.resolve());
}

export default function HockeyGame() {
  const initialized = useRef(false);
  const rafRef = useRef<number | null>(null);
  const cntTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    loadScriptsSequentially(MEDIAPIPE_SCRIPTS).then(initGame).catch(console.error);

    async function initGame() {
      const { default: G }            = await import('./gameState');
      const { default: Audio }        = await import('./audio');
      const { default: Physics }      = await import('./physics');
      const { default: Renderer }     = await import('./renderer');
      const { default: AI }           = await import('./ai');
      const { default: CameraModule } = await import('./camera');

      // ── DOM refs ──
      const elMenu       = document.getElementById('screenMenu')!;
      const elSetup      = document.getElementById('screenSetup')!;
      const elOver       = document.getElementById('screenOver')!;
      const elCnt        = document.getElementById('overlay-countdown')!;
      const elServe      = document.getElementById('overlay-serve')!;
      const elGoal       = document.getElementById('overlay-goal')!;
      const elCntNum     = document.getElementById('cntNum')!;
      const elServeTxt   = document.getElementById('serveTxt')!;
      const elGoalTxt    = document.getElementById('goalTxt')!;
      const elGoalSub    = document.getElementById('goalSub')!;
      const elWinnerTxt  = document.getElementById('winnerTxt')!;
      const elFinalScore = document.getElementById('finalScore')!;
      const elSetupBadge = document.getElementById('setupBadge')!;
      const elSetupHint  = document.getElementById('setupHint')!;
      const elBtnStart   = document.getElementById('btnStart') as HTMLButtonElement;
      const elBtn1P      = document.getElementById('btn1P')!;
      const elBtn2P      = document.getElementById('btn2P')!;
      const elBtnAgain   = document.getElementById('btnAgain')!;
      const elBtnMenu    = document.getElementById('btnMenu')!;
      const elBtnCamBg   = document.getElementById('btnCamBg')!;

      function showScreen(el: HTMLElement | null) {
        [elMenu, elSetup, elOver].forEach(s => s.classList.remove('active'));
        if (el) el.classList.add('active');
      }
      function showOverlay(el: HTMLElement, show: boolean) {
        if (show) el.classList.remove('hidden');
        else      el.classList.add('hidden');
      }

      // ── Bootstrap ──
      G.canvas      = document.getElementById('gameCanvas') as HTMLCanvasElement;
      G.ctx         = G.canvas.getContext('2d')!;
      G.videoEl     = document.getElementById('camFeed') as HTMLVideoElement;
      G.setupCanvas = document.getElementById('setupCanvas') as HTMLCanvasElement;
      Audio.init();

      // ── Camera setup screen ──
      function goSetup(mode: 'solo' | 'duo') {
        G.mode = mode;
        showScreen(elSetup);
        G.phase = 'SETUP';

        elSetupBadge.textContent = 'Requesting camera…';
        elBtnStart.disabled = true;
        elSetupHint.textContent = mode === 'solo'
          ? 'Place your hand on the LEFT side of the frame to control P1.'
          : 'P1 → left side of frame  |  P2 → right side of frame';

        CameraModule.init(G.videoEl!, {
          onReady: () => {
            elSetupBadge.textContent = '✔ Camera ready';
            elBtnStart.disabled = false;
          },
          onSetupFrame: (landmarks) => {
            Renderer.drawSetupPreview(landmarks);
          },
        });
      }

      // ── Countdown ──
      const STEPS = ['3', '2', '1', 'GO!'];
      let cntIdx = 0;

      function startCountdown() {
        showScreen(null);
        G.phase = 'COUNTDOWN';
        G.initObjects();
        AI.reset();
        showOverlay(elCnt, true);
        showOverlay(elServe, false);
        showOverlay(elGoal, false);
        cntIdx = 0;
        runCntStep();
      }

      function runCntStep() {
        elCntNum.textContent = STEPS[cntIdx];
        elCntNum.style.animation = 'none';
        void (elCntNum as HTMLElement).offsetWidth;
        elCntNum.style.animation = '';

        Audio.resume();
        if (cntIdx < 3) {
          cntTimerRef.current = setTimeout(() => { cntIdx++; runCntStep(); }, 900);
        } else {
          cntTimerRef.current = setTimeout(() => {
            showOverlay(elCnt, false);
            beginGame();
          }, 700);
        }
      }

      function beginGame() {
        G.phase = 'PLAYING';
        const first = Math.random() < 0.5 ? 0 : 1;
        G.resetForServe(first);
        showServeMessage(first);
        Audio.startMusic();
        rafRef.current = requestAnimationFrame(loop);
      }

      function showServeMessage(playerIdx: number) {
        const color = playerIdx === 0 ? 'P1' : 'P2';
        elServeTxt.textContent = `${color} SERVE`;
        showOverlay(elServe, true);
        setTimeout(() => showOverlay(elServe, false), 1800);
      }

      // ── Goal handler ──
      function handleGoal(scorerIdx: number) {
        G.score[scorerIdx]++;
        G.phase = 'GOAL';
        G.goalScorerIdx = scorerIdx;
        Audio.playGoal();

        const colorName = scorerIdx === 0 ? 'P1' : 'P2';
        elGoalTxt.textContent = 'GOAL!';
        elGoalSub.textContent = `${colorName} SCORES  •  ${G.score[0]} : ${G.score[1]}`;
        (elGoalTxt as HTMLElement).style.textShadow = scorerIdx === 0
          ? '0 0 20px #00e5ff, 0 0 50px #00e5ff80'
          : '0 0 20px #ff2d87, 0 0 50px #ff2d8780';
        showOverlay(elGoal, true);

        setTimeout(() => {
          showOverlay(elGoal, false);
          if (G.score[0] >= G.WIN_SCORE || G.score[1] >= G.WIN_SCORE) {
            endGame();
          } else {
            const nextServe = 1 - scorerIdx;
            G.resetForServe(nextServe);
            showServeMessage(nextServe);
          }
        }, G.GOAL_PAUSE);
      }

      // ── Game over ──
      function endGame() {
        G.phase = 'GAMEOVER';
        Audio.stopMusic();
        showScreen(elOver);
        const winner = G.score[0] >= G.WIN_SCORE ? 0 : 1;
        (elWinnerTxt as HTMLElement).textContent = winner === 0 ? 'PLAYER 1 WINS!' : (G.mode === 'solo' ? 'AI WINS!' : 'PLAYER 2 WINS!');
        (elWinnerTxt as HTMLElement).style.color      = winner === 0 ? '#00e5ff' : '#ff2d87';
        (elWinnerTxt as HTMLElement).style.textShadow = winner === 0 ? '0 0 16px #00e5ff' : '0 0 16px #ff2d87';
        elFinalScore.textContent = `${G.score[0]}  :  ${G.score[1]}`;
      }

      // ── Shot clock ──
      function updateShotClock(dt: number) {
        if (G.phase !== 'PLAYING') { G.shotClock.active = false; return; }

        const side = Physics.puckSide();
        const sc = G.shotClock;

        if (!sc.active) {
          sc.active = true;
          sc.side = side;
          sc.timeLeft = G.SHOT_CLOCK_DURATION;
        } else if (sc.side !== side) {
          sc.side = side;
          sc.timeLeft = G.SHOT_CLOCK_DURATION;
        } else {
          sc.timeLeft -= dt;
          if (sc.timeLeft <= 0) {
            sc.active = false;
            Audio.playFoul();
            const other = 1 - sc.side!;
            G.resetForServe(other);
            showServeMessage(other);
          }
        }
      }

      // ── Game loop ──
      function loop(now: number) {
        if (G.phase === 'GAMEOVER') return;
        rafRef.current = requestAnimationFrame(loop);

        const dt = Math.min(now - (G.lastTime || now), 50);
        G.lastTime = now;

        // Paddle movement
        const hp0 = G.handPositions[0];
        if (hp0) Physics.movePaddle(0, hp0.x, hp0.y);

        if (G.mode === 'duo') {
          const hp1 = G.handPositions[1];
          if (hp1) Physics.movePaddle(1, hp1.x, hp1.y);
        } else {
          AI.update(now);
        }

        if (G.phase === 'PLAYING') {
          const evt = Physics.updatePuck();
          updateShotClock(dt);

          if (evt === 'hit')  Audio.playHit();
          if (evt === 'wall') Audio.playWall();
          if (evt && evt.startsWith('goal:')) {
            const scorer = parseInt(evt.split(':')[1]);
            handleGoal(scorer);
          }
        }

        if (G.phase === 'SERVING') {
          G.serveTimer += dt;
          if (G.serveTimer >= G.SERVE_DELAY) {
            G.launchPuck(G.possession!);
          } else {
            const p = G.puck!;
            const pad = G.paddles![G.possession!];
            const dx = p.x - pad.x, dy = p.y - pad.y;
            const dist = Math.hypot(dx, dy);
            if (dist < p.radius + pad.radius + 2 && (Math.abs(pad.vx) + Math.abs(pad.vy)) > 2) {
              G.launchPuck(G.possession!);
            }
          }
        }

        Renderer.draw();
      }

      // ── Button listeners ──
      elBtnCamBg.addEventListener('click', () => {
        G.cameraBg = !G.cameraBg;
        elBtnCamBg.classList.toggle('active', G.cameraBg);
        elBtnCamBg.querySelector('.toggle-icon')!.textContent = G.cameraBg ? '●' : '○';
      });

      elBtn1P.addEventListener('click', () => { Audio.resume(); goSetup('solo'); });
      elBtn2P.addEventListener('click', () => { Audio.resume(); goSetup('duo');  });

      elBtnStart.addEventListener('click', () => {
        Audio.resume();
        startCountdown();
      });

      elBtnAgain.addEventListener('click', () => {
        Audio.resume();
        startCountdown();
      });

      elBtnMenu.addEventListener('click', () => {
        Audio.stopMusic();
        CameraModule.stop();
        showScreen(elMenu);
        G.phase = 'MENU';
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'm' || e.key === 'M') {
          Audio.setMusicVolume(0);
        }
      });
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (cntTimerRef.current) clearTimeout(cntTimerRef.current);
    };
  }, []);

  return (
    <div className={styles.wrapper}>
      <canvas id="gameCanvas" width={1280} height={720} />
      <video id="camFeed" playsInline autoPlay muted />

      <div id="ui">
        {/* MENU */}
        <div id="screenMenu" className="screen active">
          <div className="menu-inner">
            <h1 className="title">
              NEON<br /><span>HAND HOCKEY</span>
            </h1>
            <div className="btn-row">
              <button className="btn cyan" id="btn1P">◆ 1 PLAYER</button>
              <button className="btn pink" id="btn2P">◆ 2 PLAYERS</button>
            </div>
            <div className="option-row">
              <button className="btn-toggle" id="btnCamBg">
                <span className="toggle-icon">○</span>
                <span className="toggle-label">CAMERA BACKGROUND</span>
              </button>
            </div>
            <p className="hint">Control paddles with your hands via webcam</p>
          </div>
        </div>

        {/* CAMERA SETUP */}
        <div id="screenSetup" className="screen">
          <div className="setup-inner">
            <h2 className="subtitle">CAMERA SETUP</h2>
            <div className="preview-wrap">
              <canvas id="setupCanvas" width={480} height={360} />
              <div id="setupBadge">Requesting camera…</div>
            </div>
            <p id="setupHint" className="hint"></p>
            <button className="btn cyan" id="btnStart" disabled>▶ START GAME</button>
          </div>
        </div>

        {/* COUNTDOWN overlay */}
        <div id="overlay-countdown" className="overlay hidden">
          <span id="cntNum"></span>
        </div>

        {/* SERVE message */}
        <div id="overlay-serve" className="overlay overlay-serve hidden">
          <span id="serveTxt"></span>
        </div>

        {/* GOAL flash */}
        <div id="overlay-goal" className="overlay overlay-goal hidden">
          <span id="goalTxt">GOAL!</span>
          <span id="goalSub"></span>
        </div>

        {/* GAME OVER */}
        <div id="screenOver" className="screen">
          <div className="over-inner">
            <h2 id="winnerTxt" className="subtitle"></h2>
            <p id="finalScore" className="score-display"></p>
            <button className="btn cyan" id="btnAgain">▶ PLAY AGAIN</button>
            <button className="btn dim"  id="btnMenu">← MAIN MENU</button>
          </div>
        </div>
      </div>
    </div>
  );
}
