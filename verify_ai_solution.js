const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = path.resolve('C:/Users/ADMIN/.gemini/antigravity/brain/aa8f0873-b0d4-49d4-884f-fd2dcfb2e518');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const REMOTE_PORT = 9334;
const USER_DATA_DIR = path.join(ARTIFACT_DIR, 'edge_profile_ai');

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
  const edge = spawn(EDGE_PATH, [
    `--remote-debugging-port=${REMOTE_PORT}`,
    '--headless=new',
    `--user-data-dir=${USER_DATA_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-fre',
    '--disable-sync',
    '--window-size=1400,900',
    'http://localhost:5175/workspace?mode=geometry-3d',
  ]);

  await delay(3000);

  try {
    const targets = await getJson(`http://localhost:${REMOTE_PORT}/json`);
    const pageTarget = targets.find((t) => t.type === 'page' && t.url.includes('localhost:5175')) || targets.find((t) => t.type === 'page');
    if (!pageTarget) throw new Error('No page target found');

    const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');

    console.log('Opened 3D workspace. Opening AI Drawer...');
    await delay(2000);

    // Open AI Drawer
    await cdp.eval(`
      const aiBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('AI') || b.title?.includes('AI'));
      if (aiBtn) aiBtn.click();
    `);
    await delay(1000);

    // Click the prompt button: "Dựng hình chóp S.ABCD và tô màu mặt đáy"
    console.log('Clicking quick prompt button...');
    await cdp.eval(`
      const qpBtns = Array.from(document.querySelectorAll('button')).filter(b => b.textContent.includes('hình chóp S.ABCD') || b.textContent.includes('tam giác ABC'));
      if (qpBtns[0]) qpBtns[0].click();
    `);
    await delay(2500);

    await cdp.screenshot('verify_06_ai_solution_steps.png');
    console.log('AI Solution steps captured successfully!');
  } catch (err) {
    console.error('Error in AI test:', err);
  } finally {
    edge.kill();
  }
}

run();
