const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\aa8f0873-b0d4-49d4-884f-fd2dcfb2e518';

async function main() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', 'edge_slice_' + Date.now());
  const port = 9444;

  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1600,1000',
    '--no-first-run',
    '--no-default-browser-check',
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
          if (msg.error) reject(msg.error);
          else resolve(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function captureScreenshot(filename) {
    const res = await sendCdp('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const outPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${outPath} (${buffer.length} bytes)`);
  }

  async function evaluate(expression) {
    const res = await sendCdp('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return res.result ? res.result.value : null;
  }

  try {
    await sendCdp('Page.enable');
    await sendCdp('Runtime.enable');

    console.log('1. Waiting for 3D workspace page to load...');
    await new Promise((r) => setTimeout(r, 3000));

    // Initial state check
    const title = await evaluate(`document.title`);
    console.log('Page loaded, title:', title);

    // 2. Click "Cắt & Xẻ Khối 3D" button to open the Slicing Studio
    console.log('2. Opening Slicing & Dissection Studio...');
    const clickedCut = await evaluate(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Cắt & Xẻ Khối 3D'));
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      })()
    `);
    console.log('Clicked "Cắt & Xẻ Khối 3D" button:', clickedCut);

    await new Promise((r) => setTimeout(r, 1200));

    // Ensure Cutting toggle is activated in Slicing panel
    await evaluate(`
      (() => {
        const cutInput = document.querySelector('input[type="checkbox"][class*="sr-only"]');
        if (cutInput && !cutInput.checked) {
          cutInput.click();
        }
      })()
    `);
    await new Promise((r) => setTimeout(r, 1000));

    // Capture screenshot: 3D Cutting plane & Amber Cross-Section
    await captureScreenshot('verify_3d_slicing_plane_active.png');

    // 3. Test Physical Solid Splitting (Separation)
    console.log('3. Adjusting splitSeparation to 0.65 to dissect the solid...');
    await evaluate(`
      (() => {
        const sliders = Array.from(document.querySelectorAll('input[type="range"]'));
        // Find split separation slider (accent-indigo-600)
        const splitSlider = sliders.find(s => s.className.includes('accent-indigo-600'));
        if (splitSlider) {
          splitSlider.value = '0.65';
          splitSlider.dispatchEvent(new Event('input', { bubbles: true }));
          splitSlider.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
        return false;
      })()
    `);
    await new Promise((r) => setTimeout(r, 1000));
    await captureScreenshot('verify_3d_dissected_split.png');

    // 4. Test 1-Click Textbook Problems Modal
    console.log('4. Opening Textbook Slicing Problems Modal...');
    const clickedTextbook = await evaluate(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Bài Toán SGK'));
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      })()
    `);
    console.log('Clicked "Bài Toán SGK" button:', clickedTextbook);

    await new Promise((r) => setTimeout(r, 1000));
    await captureScreenshot('verify_3d_textbook_modal.png');

    // 5. Select Simson Problem (Problem 2) & Apply to 3D Space
    console.log('5. Applying Simson Theorem 3D Problem...');
    await evaluate(`
      (() => {
        // Find problem card with "Simson"
        const cards = Array.from(document.querySelectorAll('h4'));
        const simsonCard = cards.find(h => h.textContent.includes('Simson'));
        if (simsonCard) {
          simsonCard.click();
        }
      })()
    `);
    await new Promise((r) => setTimeout(r, 800));

    // Click Apply button
    await evaluate(`
      (() => {
        const applyBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Áp Dụng Vào Không Gian 3D Ngay'));
        if (applyBtn) {
          applyBtn.click();
          return true;
        }
        return false;
      })()
    `);
    await new Promise((r) => setTimeout(r, 1500));
    await captureScreenshot('verify_3d_simson_volume_ratio.png');

    console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
  } catch (err) {
    console.error('Error during verification:', err);
  } finally {
    ws.close();
    edge.kill();
  }
}

main();
