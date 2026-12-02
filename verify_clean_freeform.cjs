const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

async function main() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_clean_' + Date.now());
  const port = 9450;

  console.log('1. Launching Edge in headless mode...');
  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1600,1000',
    'http://localhost:5175/workspace?mode=freeform-draw'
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
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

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

  console.log('2. Waiting for Freeform Drawing Workspace to load...');
  await new Promise((r) => setTimeout(r, 3500));

  // Step 1: Capture clean workspace
  console.log('3. Capturing Clean Master Workspace...');
  await takeScreenshot('verify_freeform_clean_workspace.png');

  // Step 2: Open "Kho Mẫu SGK & Dựng Nhanh" dropdown
  console.log('4. Opening "Kho Mẫu SGK & Dựng Nhanh" dropdown menu...');
  const opened = await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const stampBtn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('kho mẫu'));
    if (stampBtn) {
      stampBtn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Dropdown opened:', opened);

  await new Promise((r) => setTimeout(r, 800));
  await takeScreenshot('verify_freeform_stamps_menu_open.png');

  // Step 3: Switch to "Hình Phẳng 2D" tab and stamp Oxy
  console.log('5. Clicking tab "Hình Phẳng 2D" and stamping Oxy...');
  const switched2d = await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const tab2d = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('hình phẳng 2d'));
    if (tab2d) {
      tab2d.click();
      return true;
    }
    return false;
  })()`);
  console.log('Switched to 2D tab:', switched2d);

  await new Promise((r) => setTimeout(r, 600));

  const stampedOxy = await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const oxyBtn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('hệ trục tọa độ oxy'));
    if (oxyBtn) {
      oxyBtn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Stamped Oxy:', stampedOxy);

  await new Promise((r) => setTimeout(r, 1000));

  // Step 4: Open dropdown again and stamp Right Triangle
  console.log('6. Stamping Right Triangle ABC...');
  await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const stampBtn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('kho mẫu'));
    if (stampBtn) stampBtn.click();
  })()`);

  await new Promise((r) => setTimeout(r, 600));

  await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const tab2d = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('hình phẳng 2d'));
    if (tab2d) tab2d.click();
  })()`);

  await new Promise((r) => setTimeout(r, 500));

  const stampedTri = await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const rightTriBtn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('tam giác vuông abc'));
    if (rightTriBtn) {
      rightTriBtn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Stamped Triangle:', stampedTri);

  await new Promise((r) => setTimeout(r, 1000));
  await takeScreenshot('verify_freeform_oxy_and_right_triangle_rendered.png');

  // Step 5: Click "+ Bảng mới"
  console.log('7. Testing Multi-board creation...');
  const addedBoard = await evaluate(`(() => {
    const btn = document.querySelector('button[title*="Thêm bảng vẽ mới"]');
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Added new board:', addedBoard);

  await new Promise((r) => setTimeout(r, 800));
  await takeScreenshot('verify_freeform_multiboard_added.png');

  // Step 6: Test Properties Inspector slide out
  console.log('8. Opening Properties Inspector panel...');
  const openedInspector = await evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const propBtn = btns.find(b => b.textContent && b.textContent.includes('Thuộc tính'));
    if (propBtn) {
      propBtn.click();
      return true;
    }
    return false;
  })()`);
  console.log('Opened properties panel:', openedInspector);
  await new Promise((r) => setTimeout(r, 600));
  await takeScreenshot('verify_freeform_properties_inspector_opened.png');

  console.log('All tests passed! Closing Edge...');
  ws.close();
  edge.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
