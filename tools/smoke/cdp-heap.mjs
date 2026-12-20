// Heap der Spielseite über das DevTools-Protokoll (für tools/smoke/dauer.py): gc, Runtime.getHeapUsage, DOM-Zähler und
// lebende Objekte einiger Klassen (Audio-Knoten, Leinwände), die bei Lecks zuerst wachsen.
// Aufruf: node tools/smoke/cdp-heap.mjs <ws://…/devtools/browser/…> (agent-browser get cdp-url). Ausgabe: eine JSON-Zeile.
const url = process.argv[2];
const ws = new WebSocket(url);
let id = 0;
const wait = new Map();
const send = (method, params, sessionId) => new Promise((res) => {
  const i = ++id;
  wait.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params: params || {}, sessionId }));
});
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
async function count(sid, name) {
  const p = await send('Runtime.evaluate', { expression: 'typeof ' + name + ' === "function" ? ' + name + '.prototype : null' }, sid);
  if (!p.result || !p.result.result || !p.result.result.objectId) return null;
  const q = await send('Runtime.queryObjects', { prototypeObjectId: p.result.result.objectId }, sid);
  const n = await send('Runtime.callFunctionOn', { objectId: q.result.objects.objectId, functionDeclaration: 'function () { return this.length; }', returnByValue: true }, sid);
  return n.result.result.value;
}
ws.onopen = async () => {
  const t = await send('Target.getTargets');
  const page = t.result.targetInfos.find((x) => x.type === 'page' && /puppenstube/.test(x.url));
  const sid = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
  const before = await send('Runtime.getHeapUsage', {}, sid);
  await send('HeapProfiler.enable', {}, sid);
  await send('HeapProfiler.collectGarbage', {}, sid);
  const after = await send('Runtime.getHeapUsage', {}, sid);
  const dom = await send('Memory.getDOMCounters', {}, sid);
  const out = { usedMB: +(after.result.usedSize / 1048576).toFixed(2), beforeMB: +(before.result.usedSize / 1048576).toFixed(2),
    nodes: dom.result.nodes, listeners: dom.result.jsEventListeners };
  for (const n of ['AudioBufferSourceNode', 'OscillatorNode', 'HTMLCanvasElement']) out[n] = await count(sid, n);
  console.log(JSON.stringify(out));
  await send('Target.detachFromTarget', { sessionId: sid });
  ws.close();
  process.exit(0);
};
setTimeout(() => { console.log('{"err":"timeout"}'); process.exit(1); }, 30000);
