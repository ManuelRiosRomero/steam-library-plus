// Screenshot a Steam window via CDP. Usage: node tools/shot.mjs [targetTitle=Steam] [out=shot.png]
const title = process.argv[2] || 'Steam';
const out = process.argv[3] || 'shot.png';
const pages = await fetch('http://127.0.0.1:8080/json').then(r => r.json()).catch(() => { console.error('Steam debugger not reachable. Start Steam with -dev.'); process.exit(1); });
const page = pages.find(p => p.title === title);
if (!page) { console.error('target not found:', title, pages.map(p => p.title)); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Page.captureScreenshot', params: { format: 'png' } }));
ws.onmessage = async (m) => {
  const r = JSON.parse(m.data);
  if (r.id !== 1) return;
  if (r.error) { console.error(r.error); process.exit(1); }
  const { writeFile } = await import('node:fs/promises');
  await writeFile(out, Buffer.from(r.result.data, 'base64'));
  console.log('saved', out);
  ws.close();
};
