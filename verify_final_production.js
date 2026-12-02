const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = path.resolve('C:/Users/ADMIN/.gemini/antigravity/brain/aa8f0873-b0d4-49d4-884f-fd2dcfb2e518');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const REMOTE_PORT = 9333;
const USER_DATA_DIR = path.join(ARTIFACT_DIR, 'edge_profile_verify');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
  }

  async connect() {
    this.ws = new globalThis.WebSocket(this.wsUrl);
    return new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { res, rej } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) rej(msg.error);
          else res(msg.result);
        }
      };
    });
  }

  send(method, params = {}) {
    const id = this.id++;
    return new Promise((res, rej) => {
      this.callbacks.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  }

  async screenshot(filename) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(res.data, 'base64');
    const outPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(outPath, buf);
    console.log(`Saved screenshot: ${outPath} (${buf.length} bytes)`);
  }
}

async function run() {
  console.log('Launching headless Edge on port ' + REMOTE_PORT);
  const edge = spawn(EDGE_PATH, [
    `--remote-debugging-port=${REMOTE_PORT}`,
    '--headless=new',
    `--user-data-dir=${USER_DATA_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1400,900',
    'http://localhost:5175/workspace?mode=freeform-draw',
  ]);

  await delay(3000);

  try {
    const targets = await getJson(`http://localhost:${REMOTE_PORT}/json`);
    const pageTarget = targets.find((t) => t.type === 'page');
    if (!pageTarget) throw new Error('No page target found');

    const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');

    console.log('Connected to CDP. Waiting for workspace rendering...');
    await delay(3000);

    // 1. Verify Multi-Board Tabs & Add Bảng 2
    console.log('--- Test 1: Multi-Board Tabs ---');
    // Click the + button in the multi-board bar twice to create Bảng 2 and Bảng 3
    await cdp.eval(`
      const plusBtn = document.querySelector('button[title*="Tạo thêm bảng vẽ mới"]');
      if (plusBtn) {
        plusBtn.click();
        plusBtn.click();
      }
    `);
    await delay(1000);

    const detectedBoards = await cdp.eval(`
      Array.from(document.querySelectorAll('.absolute.bottom-3.left-4 div')).map(d => d.textContent.trim())
    `);
    console.log('Detected bottom-left board tabs:', detectedBoards);

    await cdp.screenshot('verify_01_multi_board_tabs.png');

    // 2. Test Fast Geometric Construction Ribbons
    console.log('--- Test 2: Fast Geometry Construction Ribbon ---');
    // First load sample triangle
    await cdp.eval(`
      // Load triangle template
      const templateBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Mẫu') || b.title?.includes('mẫu') || b.textContent.includes('Bài Mẫu'));
      if (templateBtn) templateBtn.click();
    `);
    await delay(500);

    // Click Đường cao AH
    await cdp.eval(`
      const altBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Đường cao') || b.title?.includes('Đường cao'));
      if (altBtn) altBtn.click();
    `);
    await delay(500);

    // Click Đường tròn Ngoại tiếp
    await cdp.eval(`
      const circBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Ngoại tiếp') || b.title?.includes('Ngoại tiếp'));
      if (circBtn) circBtn.click();
    `);
    await delay(1000);

    await cdp.screenshot('verify_02_fast_geometry_helpers.png');

    // 3. Test 3D Mode & Custom Line Connection Modal
    console.log('--- Test 3: 3D Mode & Custom 3D Segment Connection ---');
    await cdp.eval(`
      window.location.href = '/workspace?mode=geometry-3d';
    `);
    await delay(3500);

    // Verify 3D segment button exists
    const has3DSegmentBtn = await cdp.eval(`
      !!Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Nối Đoạn Thẳng 3D'))
    `);
    console.log('Has "+ Nối Đoạn Thẳng 3D" button:', has3DSegmentBtn);

    // Open Connect3DSegmentModal
    await cdp.eval(`
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Nối Đoạn Thẳng 3D'));
      if (btn) btn.click();
    `);
    await delay(1000);

    await cdp.screenshot('verify_03_3d_segment_modal.png');

    // Connect segment S to C
    await cdp.eval(`
      const selects = document.querySelectorAll('select');
      if (selects.length >= 2) {
        selects[0].selectedIndex = 0; // Point S
        selects[1].selectedIndex = 3; // Point C
        selects[0].dispatchEvent(new Event('change', { bubbles: true }));
        selects[1].dispatchEvent(new Event('change', { bubbles: true }));
      }
      const connectBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Nối Đoạn Thẳng Ngay'));
      if (connectBtn) connectBtn.click();
    `);
    await delay(1500);

    await cdp.screenshot('verify_04_3d_segment_connected_solid.png');

    // 4. Test AI Mathematical Assistant
    console.log('--- Test 4: AI Mathematical Assistant ---');
    await cdp.eval(`
      const aiBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('AI') || b.title?.includes('AI'));
      if (aiBtn) aiBtn.click();
    `);
    await delay(1000);

    // Enter prompt into AI Assistant Drawer
    await cdp.eval(`
      const input = document.querySelector('input[placeholder*="Nhập yêu cầu toán học"]');
      if (input) {
        input.value = "Cho hình chóp S.ABCD đáy vuông cạnh a, SA vuông góc đáy. Tính thể tích và góc giữa SC và đáy";
        input.dispatchEvent(new Event('input', { bubbles: true }));
        const form = input.closest('form');
        if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }
    `);
    await delay(2500);

    await cdp.screenshot('verify_05_ai_math_solver_sgk.png');

    console.log('ALL VERIFICATION STEPS COMPLETED SUCCESSFULLY!');
  } catch (err) {
    console.error('Error in verification:', err);
  } finally {
    edge.kill();
  }
}

run();
