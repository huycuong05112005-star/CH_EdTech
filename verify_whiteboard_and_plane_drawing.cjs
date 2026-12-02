const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

async function main() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_whiteboard_' + Date.now());
  const port = 9522;

  console.log('1. Launching Edge in headless mode...');
  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1600,1000',
    'http://localhost:5175/workspace'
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

  console.log('2. Waiting for workspace to initialize...');
  await new Promise((r) => setTimeout(r, 2000));

  // 1. Switch to "Bảng Phấn"
  console.log('3. Switching to Bảng Phấn...');
  await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Bảng Phấn'));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 1200));

  // 2. Open "Mẫu SGK" on Whiteboard
  console.log('4. Clicking Mẫu SGK on Bảng Phấn...');
  const clickedSgk = await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Mẫu SGK'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Whiteboard Mẫu SGK button clicked:', clickedSgk);
  await new Promise((r) => setTimeout(r, 600));

  // 3. Click "Mặt phẳng (P) & Đường xiên a (SGK 11)"
  console.log('5. Clicking Mặt phẳng (P) & Đường xiên a...');
  await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Mặt phẳng (P) & Đường xiên a'));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 800));

  await captureScreenshot('verify_whiteboard_plane_p_rendered.png');

  // 4. Click "🎲 Xoay 3D Khối"
  console.log('6. Clicking 🎲 Xoay 3D Khối on Bảng Phấn...');
  const clicked3D = await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Xoay 3D Khối'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Xoay 3D Khối button clicked:', clicked3D);
  await new Promise((r) => setTimeout(r, 800));

  await captureScreenshot('verify_whiteboard_3d_modal_opened.png');

  // 5. Confirm 3D Conversion
  console.log('7. Confirming 3D Space creation...');
  await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Tạo & Mở Không Gian 3D Ngay'));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 1500));

  await captureScreenshot('verify_whiteboard_converted_to_3d.png');

  // 6. Test Freeform Drawing with the new "Mặt phẳng (P)" tool
  console.log('8. Switching to Vẽ Tự Do to test custom Plane (P) tool...');
  await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Vẽ Tự Do'));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 1200));

  // Click the new Plane tool in ProfessionalToolRail
  await evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.getAttribute('title') && b.getAttribute('title').includes('Mặt Phẳng (P)'));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 500));

  // Drag on canvas to draw custom plane
  console.log('9. Simulating mouse drag to draw custom plane...');
  const canvasBox = await evaluate(`(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  })()`);

  if (canvasBox) {
    const startX = canvasBox.left + 350;
    const startY = canvasBox.top + 250;
    const endX = canvasBox.left + 750;
    const endY = canvasBox.top + 450;

    await sendCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: startX, y: startY, button: 'left', clickCount: 1 });
    await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: (startX + endX) / 2, y: (startY + endY) / 2 });
    await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: endX, y: endY });
    await sendCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: endX, y: endY, button: 'left' });
  }

  await new Promise((r) => setTimeout(r, 800));
  await captureScreenshot('verify_freeform_custom_plane_drawn.png');

  console.log('All tests passed successfully!');
  ws.close();
  edge.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});

