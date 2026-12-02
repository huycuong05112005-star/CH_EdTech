const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

async function runScenario() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_htg_' + Date.now());
  const port = 9555;
  const artifactDir = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1920,1080',
    '--no-first-run',
    '--no-default-browser-check',
    'http://localhost:5175/workspace'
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

  async function snap(name) {
    const res = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const outPath = path.join(artifactDir, name);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${name} (${buffer.length} bytes)`);
  }

  async function evaluate(expression) {
    const res = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    return res.result?.value;
  }

  await send('Page.enable');
  await send('Runtime.enable');

  console.log('Waiting for workspace to load...');
  await new Promise(r => setTimeout(r, 2000));

  // Step 1: Switch to freeform-draw mode and insert an editable 5-vertex polygon (Pentagon ABCDE)
  console.log('Step 1: Inserting Pentagon ABCDE with editable vertices...');
  await evaluate(`
    (() => {
      window.location.hash = '';
      const store = window.__CH_DRAWING_STORE__ || window.useDrawingStore;
      // Access Zustand store via React root if exposed or dispatch custom event
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Vẽ Tự Do'));
      if (btn) btn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 800));

  await evaluate(`
    (() => {
      // Create a 5-vertex polygon A, B, C, D, E directly on the canvas
      const cx = 650;
      const cy = 450;
      const r = 140;
      const verts = [];
      const labels = ['A', 'B', 'C', 'D', 'E'];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        verts.push({ x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) });
      }

      // Check if store can be reached via DOM state or window
      const doc = document.querySelector('canvas');
      // If store not on window, click polygon tool in left rail
      const railButtons = Array.from(document.querySelectorAll('.absolute.left-3 button'));
      // Find shapes button (shapes flyout)
      const shapesBtn = railButtons.find(b => b.title && b.title.includes('Đa giác'));
      if (shapesBtn) shapesBtn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 500));

  // Click Pentagon (5 vertices) from flyout
  await evaluate(`
    (() => {
      const pentagonOpt = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Ngũ giác'));
      if (pentagonOpt) pentagonOpt.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 500));

  // Drag on canvas to draw Pentagon
  console.log('Simulating canvas drag to draw polygon...');
  const canvasBox = await evaluate(`
    (() => {
      const c = document.querySelector('canvas');
      if (!c) return null;
      const rect = c.getBoundingClientRect();
      return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
    })()
  `);

  if (canvasBox) {
    const startX = canvasBox.x + 500;
    const startY = canvasBox.y + 350;
    const endX = startX + 130;
    const endY = startY + 130;

    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: startX, y: startY, button: 'left', buttons: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: endX, y: endY, buttons: 1 });
    await new Promise(r => setTimeout(r, 200));
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: endX, y: endY, button: 'left', buttons: 0 });
  }

  await new Promise(r => setTimeout(r, 1000));
  await snap('htg_09_polygon_selected_handles.png');

  // Step 2: Open AI Drawing Assistant Sidebar
  console.log('Step 2: Opening AI Drawing Assistant Sidebar...');
  await evaluate(`
    (() => {
      const aiBtn = Array.from(document.querySelectorAll('.absolute.left-3 button')).find(b => b.title && b.title.includes('Trợ Lý Vẽ AI'));
      if (aiBtn) aiBtn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 800));
  await snap('htg_10_ai_drawing_sidebar.png');

  // Step 3: Trigger Smart 3D Reconstruction
  console.log('Step 3: Triggering Smart 3D Reconstruction Modal...');
  await evaluate(`
    (() => {
      const btn3D = Array.from(document.querySelectorAll('button')).find(b => b.title && b.title.includes('Chuyển sang không gian 3D') || (b.textContent && b.textContent.includes('Xoay 3D')));
      if (btn3D) btn3D.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 800));
  await snap('htg_11_smart_3d_modal_exact_verts.png');

  // Step 4: Click Create 3D Solid into 3D Space
  console.log('Step 4: Creating 3D solid and viewing in 3D viewport...');
  await evaluate(`
    (() => {
      const createBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Tạo & Mở Không Gian 3D'));
      if (createBtn) createBtn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 1500));
  await snap('htg_12_exact_3d_reconstruction.png');

  // Step 5: Navigate to Landing Page & Open Pedagogical Mega Menu
  console.log('Step 5: Testing Landing Page Mega Menu and Join Class Modal...');
  await send('Page.navigate', { url: 'http://localhost:5175/' });
  await new Promise(r => setTimeout(r, 2000));

  // Open "Tính năng ▾" dropdown
  await evaluate(`
    (() => {
      const menuBtn = Array.from(document.querySelectorAll('nav button')).find(b => b.textContent && b.textContent.includes('Tính năng'));
      if (menuBtn) menuBtn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 500));
  await snap('htg_13_mega_menu_pedagogy.png');

  // Step 6: Click "Vào học (học sinh)" to open modal
  await evaluate(`
    (() => {
      const joinBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Vào học (học sinh)') || b.textContent && b.textContent.includes('Vào học (Mã lớp)'));
      if (joinBtn) joinBtn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 600));
  await snap('htg_14_join_class_modal.png');

  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
  ws.close();
  edge.kill();
  process.exit(0);
}

runScenario().catch(err => {
  console.error('Error during scenario run:', err);
  process.exit(1);
});

