const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const viewports = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 }
];

async function captureUrl(url, screenshotName, width = 1920, height = 1080) {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_test_' + Date.now() + Math.random().toString(36).substring(7));
  const port = 9333 + Math.floor(Math.random() * 500);

  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    `--window-size=${width},${height}`,
    '--no-first-run',
    '--no-default-browser-check',
    url
  ]);

  let pageWsUrl = null;
  for (let i = 0; i < 20; i++) {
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
    throw new Error('CDP target not found for ' + url);
  }

  const ws = new globalThis.WebSocket(pageWsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let idCounter = 1;
  const pending = new Map();
  const consoleLogs = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Runtime.consoleAPICalled') {
      consoleLogs.push({ type: msg.params.type, args: msg.params.args.map(a => a.value || a.description) });
    } else if (msg.method === 'Runtime.exceptionThrown') {
      consoleLogs.push({ type: 'EXCEPTION', text: msg.params.exceptionDetails?.text, desc: msg.params.exceptionDetails?.exception?.description });
    }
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

  await send('Page.enable');
  await send('Runtime.enable');
  await send('DOM.enable');

  await new Promise(r => setTimeout(r, 2500));

  // Check horizontal overflow
  const evalResult = await send('Runtime.evaluate', {
    expression: `(() => {
      const scrollW = document.documentElement.scrollWidth;
      const clientW = document.documentElement.clientWidth;
      const hasHorizontalOverflow = scrollW > clientW;
      const canvasCount = document.querySelectorAll('canvas').length;
      return {
        url: window.location.href,
        clientWidth: clientW,
        scrollWidth: scrollW,
        hasHorizontalOverflow,
        canvasCount,
        title: document.title
      };
    })()`,
    returnByValue: true
  });

  const screenshot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = path.join('C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518', screenshotName);
  fs.writeFileSync(outPath, Buffer.from(screenshot.data, 'base64'));

  ws.close();
  edge.kill();

  return {
    eval: evalResult.result.value,
    logs: consoleLogs,
    screenshotPath: outPath
  };
}

async function runAll() {
  console.log('Testing Landing Page at 1920x1080...');
  const landing1920 = await captureUrl('http://localhost:5175/', 'landing_live_1920.png', 1920, 1080);
  console.log('Landing Page 1920 Result:', landing1920.eval);

  console.log('Testing Landing Page at 1366x768...');
  const landing1366 = await captureUrl('http://localhost:5175/', 'landing_live_1366.png', 1366, 768);
  console.log('Landing Page 1366 Result:', landing1366.eval);

  console.log('Testing Workspace at 1920x1080...');
  const ws1920 = await captureUrl('http://localhost:5175/workspace', 'workspace_live_1920.png', 1920, 1080);
  console.log('Workspace 1920 Result:', ws1920.eval);

  console.log('Testing Workspace at 1366x768...');
  const ws1366 = await captureUrl('http://localhost:5175/workspace', 'workspace_live_1366.png', 1366, 768);
  console.log('Workspace 1366 Result:', ws1366.eval);

  console.log('ALL TESTS COMPLETED SUCCESSFULLY.');
}

runAll().catch(e => {
  console.error('Test suite failed:', e);
  process.exit(1);
});

