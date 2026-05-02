import G, { Landmark } from './gameState';
import Renderer from './renderer';

let mpHands: any = null;
let mpCamera: any = null;
let ready = false;
let onReadyCb: (() => void) | null = null;
let setupPreviewCb: ((landmarks: Landmark[][] | null) => void) | null = null;

function onResults(results: any) {
  G.rawHands = results.multiHandLandmarks || [];

  if (G.phase === 'SETUP' && setupPreviewCb) {
    setupPreviewCb(G.rawHands.length > 0 ? G.rawHands : null);
  }

  if (G.mode === 'solo') {
    G.handPositions[0] = G.rawHands.length > 0 ? landmarkToCanvas(G.rawHands[0]) : null;
    G.handPositions[1] = null;
  } else {
    const p1Hand: Landmark[][] = [], p2Hand: Landmark[][] = [];
    G.rawHands.forEach((landmarks: Landmark[]) => {
      const mx = 1 - landmarks[0].x;
      if (mx < 0.5) p1Hand.push(landmarks);
      else          p2Hand.push(landmarks);
    });
    G.handPositions[0] = p1Hand.length > 0 ? landmarkToCanvas(p1Hand[0]) : null;
    G.handPositions[1] = p2Hand.length > 0 ? landmarkToCanvas(p2Hand[0]) : null;
  }
}

function landmarkToCanvas(landmarks: Landmark[]) {
  const lm = landmarks[9];
  const { T } = G;
  const mx = 1 - lm.x;
  return {
    x: T.x + mx * T.w,
    y: T.y + lm.y * T.h,
    landmarks,
  };
}

async function init(videoEl: HTMLVideoElement, { onReady, onSetupFrame }: {
  onReady?: () => void;
  onSetupFrame?: (landmarks: Landmark[][] | null) => void;
} = {}) {
  onReadyCb      = onReady      || null;
  setupPreviewCb = onSetupFrame || null;

  try {
    // Access MediaPipe globals loaded from CDN
    const HandsClass = (window as any).Hands;
    const CameraClass = (window as any).Camera;

    if (!HandsClass) throw new Error('MediaPipe Hands not loaded');
    if (!CameraClass) throw new Error('MediaPipe Camera not loaded');

    mpHands = new HandsClass({
      locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });
    mpHands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.50,
    });
    mpHands.onResults(onResults);

    mpCamera = new CameraClass(videoEl, {
      onFrame: async () => {
        await mpHands.send({ image: videoEl });
      },
      width: 640,
      height: 480,
    });

    await mpCamera.start();
    ready = true;
    if (onReadyCb) onReadyCb();
  } catch (e: any) {
    console.error('Camera init error:', e);
    const badge = document.getElementById('setupBadge');
    if (badge) {
      badge.textContent = e.name === 'NotAllowedError'
        ? '⚠ Camera permission denied'
        : `⚠ Camera error: ${e.message}`;
    }
  }
}

function stop() {
  if (mpCamera) { try { mpCamera.stop(); } catch (_) {} }
  ready = false;
}

function isReady() { return ready; }

const CameraModule = { init, stop, isReady };
export default CameraModule;
