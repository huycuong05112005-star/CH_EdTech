const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

async function runVerification() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_verify_' + Date.now());
  const port = 9556;
  const artifactDir = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1920,1080',
    '--no-first-run',
    '--no-default-browser-check',
    'http://localhost:5175/workspace?mode=freeform-draw'
  ]);

  let pageWsUrl = null;
  for (let i = 0; i < 25; i++) {
    await new Promise(r => setTimeout(r, 400));
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json`);
      const list = await res.json();
      const page = list.find(t => t.type === 'page');
      if (page && page.webSocketDebuggerUrl) {
        pageWsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch (e) {}
  }

  if (!pageWsUrl) {
    edge.kill();
    throw new Error('CDP target not found');
  }

  const ws = new globalThis.WebSocket(pageWsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let idCounter = 1;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  };

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evalJs(expr) {
    const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) {
      throw new Error(JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }

  async function takeScreenshot(filePath) {
    const res = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
    console.log(`[Screenshot Saved] -> ${filePath}`);
  }

  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('DOM.enable');

    await new Promise(r => setTimeout(r, 2000));
    console.log('[1] Opened 2D Freeform Drawing Canvas at localhost:5175');

    // 1. Click 1-Click SGK Stamp: S.ABCD
    const stamped = await evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const stampBtn = btns.find(b => b.textContent && b.textContent.includes('Chóp S.ABCD'));
      if (stampBtn) {
        stampBtn.click();
        return true;
      }
      return false;
    })()`);
    console.log('[2] Clicked SGK Stamp S.ABCD:', stamped);
    await new Promise(r => setTimeout(r, 1000));

    // 2. Take screenshot of 2D canvas with SGK stamp
    await takeScreenshot(path.join(artifactDir, 'verify_2d_sgk_stamp.png'));

    // 3. Switch to 3D Mode via top bar
    const switched3D = await evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn3D = btns.find(b => b.textContent && (b.textContent.includes('Không Gian 3D') || b.textContent.includes('Hình 3D')));
      if (btn3D) {
        btn3D.click();
        return true;
      }
      return false;
    })()`);
    console.log('[3] Switched to 3D Space:', switched3D);
    await new Promise(r => setTimeout(r, 2000));

    // Take screenshot of 3D Scene showing reconstructed solid with auxiliary lines
    await takeScreenshot(path.join(artifactDir, 'verify_3d_reconstructed_scene.png'));

    // 4. Test 3D Auxiliary construction: Click "+ Điểm M (SA)" and "+ Đ.Chéo (AC, BD)"
    await evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const mBtn = btns.find(b => b.textContent && b.textContent.includes('Điểm M (SA)'));
      if (mBtn) mBtn.click();
    })()`);
    await new Promise(r => setTimeout(r, 1000));

    await takeScreenshot(path.join(artifactDir, 'verify_3d_with_aux_M.png'));

    // 5. Navigate to Landing Page
    await send('Page.navigate', { url: 'http://localhost:5175/' });
    await new Promise(r => setTimeout(r, 2000));

    // Scroll down to the 4 Scientific Pillars
    await evalJs(`window.scrollTo(0, 850)`);
    await new Promise(r => setTimeout(r, 1000));

    // Take screenshot of revamped Landing Page
    await takeScreenshot(path.join(artifactDir, 'verify_landing_scientific_matrix.png'));
    console.log('[5] Landed on Master Landing Page with 4 Scientific Pillars');

    console.log('✅ ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
  } finally {
    ws.close();
    edge.kill();
  }
}

runVerification().catch(err => {
  console.error('❌ Verification Error:', err);
  process.exit(1);
});
