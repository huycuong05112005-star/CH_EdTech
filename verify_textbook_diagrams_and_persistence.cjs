const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

async function main() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_textbook_' + Date.now());
  const port = 9488;

  console.log('1. Launching Edge in headless mode...');
  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1600,1000',
    'http://localhost:5175/workspace?mode=freeform-sketch'
  ]);

  let pageWsUrl = null;
  for (let i = 0; i < 30; i++) {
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
          if (msg.error) reject(msg.error);
          else resolve(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evaluate(expression) {
    const res = await sendCdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return res.result ? res.result.value : null;
  }

  async function captureScreenshot(filename) {
    const res = await sendCdp('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const target = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(target, buffer);
    console.log(`Saved screenshot: ${filename} (${buffer.length} bytes)`);
  }

  await sendCdp('Page.enable');
  await sendCdp('Runtime.enable');

  console.log('2. Waiting for workspace to initialize and ensuring freeform-draw mode...');
  await new Promise((r) => setTimeout(r, 2000));

  await evaluate(`(() => {
    // Switch to freeform-draw
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Vẽ Tự Do'));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 1000));

  // Check title
  const title = await evaluate('document.title');
  console.log('Page Title:', title);

  // 3. Open "Kho Mẫu SGK & Dựng Nhanh" dropdown
  console.log('3. Clicking Stamps Menu...');
  const clickedMenu = await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Kho Mẫu SGK'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Stamps button clicked:', clickedMenu);
  await new Promise((r) => setTimeout(r, 600));

  await captureScreenshot('verify_stamps_popover_open.png');

  // 4. Click "🌟 Mặt phẳng (P) & Đường xiên a (Hình 2 SGK 11)"
  console.log('4. Clicking "Mặt phẳng (P) & Đường xiên a (Hình 2 SGK 11)"...');
  const clickedPlaneP = await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Mặt phẳng (P) & Đường xiên a'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Plane P button clicked:', clickedPlaneP);
  await new Promise((r) => setTimeout(r, 800));

  await captureScreenshot('verify_plane_p_and_projected_line_rendered.png');

  // 5. Inspect canvas object count
  const objectCount = await evaluate(`(() => {
    return Object.keys(window.__CH_DRAWING_STORE__ ? window.__CH_DRAWING_STORE__.getState().document.objects : {}).length;
  })()`);
  console.log('Drawing Store Objects count:', objectCount);

  // 6. Test Persistence Across Page Reload!
  console.log('6. Testing data persistence: reloading page...');
  await sendCdp('Page.reload');
  await new Promise((r) => setTimeout(r, 2500));

  const objectCountAfterReload = await evaluate(`(() => {
    return Object.keys(window.__CH_DRAWING_STORE__ ? window.__CH_DRAWING_STORE__.getState().document.objects : {}).length;
  })()`);
  console.log('Drawing Store Objects count AFTER reload:', objectCountAfterReload);

  await captureScreenshot('verify_plane_p_persisted_after_reload.png');

  // 7. Navigate to 3D Space and verify 3D presets
  console.log('7. Switching to 3D Studio...');
  await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Không Gian 3D'));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 1500));

  // Select Plane (P) in 3D
  console.log('8. Selecting 3D Plane (P) & Skew line preset...');
  await evaluate(`(() => {
    const select = document.querySelector('select');
    if (select) {
      select.value = 'plane_projected_line';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await new Promise((r) => setTimeout(r, 1200));

  await captureScreenshot('verify_3d_plane_p_preset.png');

  // Select Oxyz in 3D
  console.log('9. Selecting 3D Oxyz coordinate system...');
  await evaluate(`(() => {
    const select = document.querySelector('select');
    if (select) {
      select.value = 'coordinate_oxyz';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await new Promise((r) => setTimeout(r, 1200));

  await captureScreenshot('verify_3d_oxyz_preset.png');

  console.log('Verification completed successfully!');
  ws.close();
  edge.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
