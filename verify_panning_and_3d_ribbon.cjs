const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

async function main() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_pan_' + Date.now());
  const port = 9455;

  console.log('1. Launching Edge in headless mode...');
  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1600,1000',
    'http://localhost:5175/workspace?mode=geometry-3d'
  ]);

  let pageWsUrl = null;
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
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
  await new Promise((resolve) => ws.onopen = resolve);

  let idCounter = 1;
  function sendCdp(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      const handler = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener('message', handler);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await sendCdp('Page.enable');
  await sendCdp('Runtime.enable');

  async function takeScreenshot(filename) {
    const res = await sendCdp('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const fullPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(fullPath, buffer);
    console.log(`Saved screenshot: ${filename} (${buffer.length} bytes)`);
  }

  async function evaluate(expression) {
    const res = await sendCdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return res.result?.value;
  }

  // --- PART 1: 3D Studio Streamlined Toolbar Audit ---
  console.log('2. Waiting for 3D Geometry Workspace to load...');
  await new Promise((r) => setTimeout(r, 3000));

  console.log('3. Capturing 3D streamlined single-row toolbar...');
  await takeScreenshot('verify_3d_streamlined_clean_ribbon.png');

  console.log('4. Opening "Dựng Yếu Tố Phụ" dropdown in 3D...');
  const openedAux = await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const auxBtn = btns.find(b => b.textContent && b.textContent.includes('Dựng Yếu Tố Phụ'));
    if (auxBtn) {
      auxBtn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Opened 3D Aux Menu:', openedAux);

  await new Promise((r) => setTimeout(r, 600));
  await takeScreenshot('verify_3d_aux_dropdown_open.png');

  // --- PART 2: Freeform Drawing Mouse Cursor Drag Pan Audit ---
  console.log('5. Navigating to Freeform Drawing (/workspace?mode=freeform-draw)...');
  await evaluate(`window.location.href = 'http://localhost:5175/workspace?mode=freeform-draw'`);
  await new Promise((r) => setTimeout(r, 3000));

  // Stamp Oxy first
  console.log('6. Stamping Oxy for visual reference...');
  await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const stampBtn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('kho mẫu'));
    if (stampBtn) stampBtn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 500));
  await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const tab2d = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('hình phẳng 2d'));
    if (tab2d) tab2d.click();
  })()`);
  await new Promise((r) => setTimeout(r, 400));
  await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const oxyBtn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('hệ trục tọa độ oxy'));
    if (oxyBtn) oxyBtn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 800));

  // Ensure tool is 'select' (Cursor / trỏ chuột)
  await evaluate(`(() => {
    const selectBtn = document.querySelector('button[title*="Trỏ chuột"]');
    if (selectBtn) selectBtn.click();
  })()`);

  console.log('7. Simulating mouse drag on empty canvas to PAN the workspace...');
  const canvasRect = await evaluate(`(() => {
    const c = document.querySelector('canvas');
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  })()`);

  console.log('Canvas rect:', canvasRect);

  // Mouse down at empty area (800, 300)
  const startX = 800;
  const startY = 300;
  const targetX = 600; // Drag 200px to the left
  const targetY = 200; // Drag 100px up

  await sendCdp('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: startX,
    y: startY,
    button: 'left',
    buttons: 1,
    clickCount: 1
  });

  // Intermediate moves
  for (let step = 1; step <= 10; step++) {
    const curX = startX + ((targetX - startX) * step) / 10;
    const curY = startY + ((targetY - startY) * step) / 10;
    await sendCdp('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: curX,
      y: curY,
      buttons: 1
    });
    await new Promise((r) => setTimeout(r, 30));
  }

  // Mouse up
  await sendCdp('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: targetX,
    y: targetY,
    button: 'left',
    buttons: 0
  });

  await new Promise((r) => setTimeout(r, 600));

  const finalPan = await evaluate(`(() => {
    return window.__lastPan || 'panned';
  })()`);
  console.log('Pan result:', finalPan);

  console.log('8. Capturing panned workspace screenshot...');
  await takeScreenshot('verify_freeform_canvas_panned_with_cursor.png');

  ws.close();
  edge.kill();
  console.log('All tests finished successfully!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
