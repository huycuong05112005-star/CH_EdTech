const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

async function main() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_audit_' + Date.now());
  const port = 9452;

  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1600,1000',
    'http://localhost:5175/'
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

  const ws = new globalThis.WebSocket(pageWsUrl);
  await new Promise((resolve) => ws.onopen = resolve);

  let idCounter = 1;
  function sendCdp(method, params = {}) {
    return new Promise((resolve) => {
      const id = idCounter++;
      const handler = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener('message', handler);
          resolve(msg.result);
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

  async function navigateTo(url) {
    await sendCdp('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, 2500));
  }

  console.log('1. Checking Landing Page...');
  await takeScreenshot('audit_landing_page.png');

  console.log('2. Checking Teacher Dashboard...');
  await navigateTo('http://localhost:5175/teacher');
  await takeScreenshot('audit_teacher_dashboard.png');

  console.log('3. Checking Student Dashboard...');
  await navigateTo('http://localhost:5175/student');
  await takeScreenshot('audit_student_dashboard.png');

  console.log('4. Checking Soạn Đề A4...');
  await navigateTo('http://localhost:5175/soan-de');
  await takeScreenshot('audit_soan_de.png');

  console.log('5. Checking Slide Studio...');
  await navigateTo('http://localhost:5175/slides');
  await takeScreenshot('audit_slides_studio.png');

  ws.close();
  edge.kill();
  console.log('Finished capturing audit screenshots!');
  process.exit(0);
}

main().catch(console.error);

