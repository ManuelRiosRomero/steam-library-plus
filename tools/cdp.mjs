// Run a JS expression inside a Steam window via the Chrome DevTools Protocol.
// Needs Steam started with -dev (CEF debugger on http://127.0.0.1:8080).
// Usage: node tools/cdp.js "<expression>" [targetTitle=SharedJSContext]
// Example: node tools/cdp.js "appStore.allApps.length"
const expr = process.argv[2];
const title = process.argv[3] || 'SharedJSContext';
if (!expr) { console.error('usage: node tools/cdp.js "<expr>" [targetTitle]'); process.exit(1); }

const pages = await fetch('http://127.0.0.1:8080/json').then(r => r.json()).catch(() => { console.error('Steam debugger not reachable. Start Steam with -dev.'); process.exit(1); });
const page = pages.find(p => p.title === title);
if (!page) { console.error('target not found:', title, '\navailable:', pages.map(p => p.title)); process.exit(1); }

const ws = new WebSocket(page.webSocketDebuggerUrl);
ws.onopen = () => ws.send(JSON.stringify({
  id: 1, method: 'Runtime.evaluate',
  params: { expression: expr, awaitPromise: true, returnByValue: true },
}));
ws.onmessage = (m) => {
  const r = JSON.parse(m.data);
  if (r.id !== 1) return;
  const res = r.result?.result;
  if (r.result?.exceptionDetails) console.error('EXCEPTION:', r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  else console.log(typeof res?.value === 'string' ? res.value : JSON.stringify(res?.value, null, 2));
  ws.close();
};
ws.onerror = (e) => { console.error('ws error', e.message); process.exit(1); };
