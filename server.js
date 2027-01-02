'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const os = require('os');
const { WebSocketServer } = require('ws');

const PORT = parseInt(process.env.PORT || process.argv[2] || '5066', 10);
const PUBLIC_DIR = path.join(__dirname, 'public');
const VALID_HEROES = new Set(['kael', 'raijin', 'selene', 'sylph', 'kuro', 'aurelia', 'atlas', 'nyx', 'solaris', 'renji', 'chronos', 'gojo', 'toji', 'sukuna', 'megumi']);

function getPublicTunnelUrl() {
  try {
    const p = path.join(__dirname, 'tunnel_url.txt');
    if (fs.existsSync(p)) {
      const u = fs.readFileSync(p, 'utf8').trim();
      if (/^https?:\/\//i.test(u)) return u;
    }
  } catch (_) {}
  return null;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.vrm': 'model/gltf-binary',
  '.glb': 'model/gltf-binary'
};

function getLanIp() {
  const ifaces = os.networkInterfaces();
  let fallback = '127.0.0.1';
  for (const name of Object.keys(ifaces)) {
    if (/vmware|virtual|vbox|hyper-v|vethernet|loopback|tailscale|wsl/i.test(name)) continue;
    for (const info of ifaces[name] || []) {
      if (info.family === 'IPv4' && !info.internal) {
        if (info.address.startsWith('192.168.') || info.address.startsWith('10.')) {
          return info.address;
        }
        fallback = info.address;
      }
    }
  }
  return fallback;
}

// ---------- Hybrid Static File Handler (In-Memory Gzip for <=2MB, Zero-RAM Streaming for .VRM) ----------
const fileCache = new Map();
const MAX_MEM_CACHE_BYTES = 2 * 1024 * 1024;

function resolveStaticFile(relPath) {
  const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  let fullPath = path.join(PUBLIC_DIR, safePath);
  if (!fullPath.startsWith(PUBLIC_DIR)) return null;
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    fullPath = path.join(PUBLIC_DIR, 'index.html');
  }
  const stat = fs.statSync(fullPath);
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const etag = `"${stat.size}-${Math.floor(stat.mtimeMs)}"`;

  if (stat.size > MAX_MEM_CACHE_BYTES) {
    return { streamPath: fullPath, size: stat.size, contentType, mtimeMs: stat.mtimeMs, etag };
  }

  const cached = fileCache.get(fullPath);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached;
  }
  const raw = fs.readFileSync(fullPath);
  const shouldGzip = raw.length > 1024 && /^(text\/|application\/javascript|application\/json|image\/svg)/.test(contentType);
  const gz = shouldGzip ? zlib.gzipSync(raw, { level: 6 }) : null;
  const entry = { raw, gz, size: raw.length, contentType, mtimeMs: stat.mtimeMs, etag };
  fileCache.set(fullPath, entry);
  return entry;
}

// ---------- Online 1v1 Duel State ----------
let nextClientId = 1;
const clients = new Map(); // id -> client
const matchQueue = []; // array of clientIds waiting for quick 1v1
const rooms = new Map(); // code -> { code, hostId, guestId, createdAt, active, startedAt }

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

function sendJson(ws, obj) {
  if (!ws || ws.readyState !== 1) return;
  try {
    ws.send(JSON.stringify(obj), { compress: false, binary: false });
  } catch (_) {}
}

function removeFromQueue(clientId) {
  const idx = matchQueue.indexOf(clientId);
  if (idx !== -1) matchQueue.splice(idx, 1);
}

function broadcastStats() {
  const payload = {
    type: 'server_stats',
    online: clients.size,
    queuing: matchQueue.length,
    activeDuels: Array.from(rooms.values()).filter(r => r.active).length
  };
  for (const c of clients.values()) {
    sendJson(c.ws, payload);
  }
}

function getOpponent(client) {
  if (!client || !client.roomCode) return null;
  const room = rooms.get(client.roomCode);
  if (!room) return null;
  const oppId = room.hostId === client.id ? room.guestId : room.hostId;
  return oppId ? clients.get(oppId) || null : null;
}

function leaveRoom(client, notifyReason) {
  if (!client || !client.roomCode) return;
  const code = client.roomCode;
  const room = rooms.get(code);
  client.roomCode = null;
  client.side = null;
  if (!room) return;
  const oppId = room.hostId === client.id ? room.guestId : room.hostId;
  if (oppId && clients.has(oppId)) {
    const opp = clients.get(oppId);
    opp.roomCode = null;
    opp.side = null;
    sendJson(opp.ws, { type: 'opponent_left', reason: notifyReason || 'Đối thủ đã rời trận.' });
  }
  rooms.delete(code);
  broadcastStats();
}

const VALID_MAPS = new Set(['mondstadt', 'huanglong', 'moonlit', 'snowpeak', 'shibuya']);

function triggerSyncedCountdown(room, durationMs = 3500) {
  if (!room || room.countdownSent) return;
  room.countdownSent = true;
  if (room.readyTimer) { clearTimeout(room.readyTimer); room.readyTimer = null; }
  const host = clients.get(room.hostId);
  const guest = clients.get(room.guestId);
  const payload = { type: 'countdown_go', durationMs, round: room.round || 1, p1Wins: room.p1Wins || 0, p2Wins: room.p2Wins || 0 };
  if (host) sendJson(host.ws, payload);
  if (guest) sendJson(guest.ws, payload);
}

function armRoomReadyHandshake(room, durationMs = 3500) {
  room.readyClients = new Set();
  room.countdownSent = false;
  if (room.readyTimer) clearTimeout(room.readyTimer);
  // Safety cap: if one phone takes >4.5s to load VRM, start synced countdown anyway so room never hangs
  room.readyTimer = setTimeout(() => triggerSyncedCountdown(room, durationMs), 4500);
}

function startDuelRoom(host, guest, code, opts = {}) {
  removeFromQueue(host.id);
  removeFromQueue(guest.id);
  const roomCode = code || genRoomCode();
  const prevRoom = rooms.get(roomCode);
  const bo = (opts.bo === 3 || (prevRoom && prevRoom.bo === 3)) ? 3 : 1;
  const mapId = VALID_MAPS.has(opts.mapId) ? opts.mapId : (prevRoom && VALID_MAPS.has(prevRoom.mapId) ? prevRoom.mapId : 'shibuya');
  const room = {
    code: roomCode,
    hostId: host.id,
    guestId: guest.id,
    bo,
    mapId,
    p1Wins: 0,
    p2Wins: 0,
    round: 1,
    createdAt: Date.now(),
    startedAt: Date.now(),
    active: true,
    rematchVotes: new Set(),
    readyClients: new Set(),
    countdownSent: false,
    readyTimer: null
  };
  rooms.set(roomCode, room);
  host.roomCode = roomCode;
  host.side = 'p1';
  guest.roomCode = roomCode;
  guest.side = 'p2';

  armRoomReadyHandshake(room, 3500);

  sendJson(host.ws, {
    type: 'match_start',
    roomCode,
    side: 'p1',
    bo,
    mapId,
    self: { id: host.id, name: host.name, heroId: host.heroId },
    opponent: { id: guest.id, name: guest.name, heroId: guest.heroId },
    seed: Date.now()
  });

  sendJson(guest.ws, {
    type: 'match_start',
    roomCode,
    side: 'p2',
    bo,
    mapId,
    self: { id: guest.id, name: guest.name, heroId: guest.heroId },
    opponent: { id: host.id, name: host.name, heroId: host.heroId },
    seed: Date.now()
  });

  broadcastStats();
}

function tryMatchQueue() {
  while (matchQueue.length >= 2) {
    const id1 = matchQueue.shift();
    const id2 = matchQueue.shift();
    const c1 = clients.get(id1);
    const c2 = clients.get(id2);
    if (!c1 || c1.ws.readyState !== 1) {
      if (c2 && c2.ws.readyState === 1) matchQueue.unshift(id2);
      continue;
    }
    if (!c2 || c2.ws.readyState !== 1) {
      matchQueue.unshift(id1);
      continue;
    }
    startDuelRoom(c1, c2, null);
  }
}

// ---------- HTTP Server ----------
const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  // Local-only 3D VRM Studio Portrait saver (127.0.0.1 / ::1 only)
  if (req.method === 'POST' && pathname === '/api/save-portrait') {
    const ip = req.socket.remoteAddress || '';
    const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
    const heroId = urlObj.searchParams.get('id') || '';
    if (!isLocal || !VALID_HEROES.has(heroId)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false }));
      return;
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const b64 = String(body.dataUrl || '').replace(/^data:image\/jpeg;base64,/, '');
        const outPath = path.join(PUBLIC_DIR, 'assets', 'portraits', `${heroId}.jpg`);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
        fileCache.delete(outPath);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, id: heroId, bytes: fs.statSync(outPath).size }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, err: String(e) }));
      }
    });
    return;
  }

  // CORS for mobile APK WebView & remote access
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname === '/api/health' || pathname === '/api/status' || pathname === '/healthz') {
    const body = JSON.stringify({
      ok: true,
      game: 'Aether Blade 3D',
      version: '3.0.0',
      port: PORT,
      lanIp: getLanIp(),
      publicUrl: getPublicTunnelUrl(),
      heroes: Array.from(VALID_HEROES),
      online: clients.size,
      queuing: matchQueue.length,
      activeDuels: Array.from(rooms.values()).filter(r => r.active).length,
      uptimeSec: Math.floor(process.uptime())
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
    return;
  }

  const reqFile = pathname === '/' ? '/index.html' : pathname;
  const entry = resolveStaticFile(reqFile);
  if (!entry) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const isHtml = entry.contentType.startsWith('text/html');
  const isModelOrImg = entry.contentType === 'model/gltf-binary' || entry.contentType.startsWith('image/');
  const headers = {
    'Content-Type': entry.contentType,
    'ETag': entry.etag,
    'Cache-Control': isHtml ? 'no-cache' : (isModelOrImg ? 'public, max-age=604800, immutable' : 'public, max-age=300')
  };

  if (req.headers['if-none-match'] === entry.etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  if (entry.streamPath) {
    headers['Content-Length'] = entry.size;
    res.writeHead(200, headers);
    const stream = fs.createReadStream(entry.streamPath);
    stream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
    stream.pipe(res);
    return;
  }

  const acceptEnc = String(req.headers['accept-encoding'] || '');
  if (entry.gz && acceptEnc.includes('gzip')) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(200, headers);
    res.end(entry.gz);
  } else {
    res.writeHead(200, headers);
    res.end(entry.raw);
  }
});

// ---------- WebSocket Duel Server (Zero-Latency TCP_NODELAY, No Per-Message Compression Overhead) ----------
const wss = new WebSocketServer({ server, path: '/ws/duel', perMessageDeflate: false });

wss.on('connection', (ws, req) => {
  // Disable Nagle's algorithm so 30Hz PvP packets flush immediately with 0ms TCP buffering delay!
  if (req && req.socket) {
    try {
      req.socket.setNoDelay(true);
      req.socket.setKeepAlive(true, 10000);
    } catch (_) {}
  }
  const id = `p${nextClientId++}`;
  const client = {
    id,
    ws,
    name: `Lữ Khách #${id.slice(1)}`,
    heroId: 'kael',
    roomCode: null,
    side: null,
    lastPing: Date.now()
  };
  clients.set(id, client);

  sendJson(ws, {
    type: 'welcome',
    id,
    online: clients.size,
    queuing: matchQueue.length,
    lanIp: getLanIp(),
    port: PORT
  });
  broadcastStats();

  ws.on('message', (raw) => {
    client.lastPing = Date.now();
    const str = raw.toString();
    // Ultra-fast zero-overhead relay for compact 25Hz state packets ({ t: 's', ... })!
    if (str.charCodeAt(0) === 123 && str.indexOf('"t":"s"') !== -1) {
      const opp = getOpponent(client);
      if (opp && opp.ws && opp.ws.readyState === 1) {
        try { opp.ws.send(str, { compress: false, binary: false }); } catch (_) {}
      }
      return;
    }
    let msg;
    try {
      msg = JSON.parse(str);
    } catch (_) {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong', t: msg.t || Date.now(), online: clients.size });
      return;
    }

    switch (msg.type) {
      case 'match_ready': {
        if (!client.roomCode) break;
        const room = rooms.get(client.roomCode);
        if (!room || room.countdownSent) break;
        if (!room.readyClients) room.readyClients = new Set();
        room.readyClients.add(client.id);
        if (room.readyClients.has(room.hostId) && room.readyClients.has(room.guestId)) {
          triggerSyncedCountdown(room, room.round > 1 ? 3000 : 3500);
        }
        break;
      }

      case 'profile': {
        if (typeof msg.name === 'string' && msg.name.trim()) {
          client.name = msg.name.trim().slice(0, 20);
        }
        if (typeof msg.heroId === 'string' && VALID_HEROES.has(msg.heroId)) {
          client.heroId = msg.heroId;
        }
        break;
      }

      case 'queue_join': {
        if (typeof msg.name === 'string' && msg.name.trim()) client.name = msg.name.trim().slice(0, 20);
        if (typeof msg.heroId === 'string' && VALID_HEROES.has(msg.heroId)) {
          client.heroId = msg.heroId;
        }
        leaveRoom(client, 'Đối thủ chuyển sang ghép trận mới.');
        if (!matchQueue.includes(client.id)) {
          matchQueue.push(client.id);
        }
        sendJson(ws, { type: 'queue_status', queued: true, queuing: matchQueue.length });
        broadcastStats();
        tryMatchQueue();
        break;
      }

      case 'queue_cancel': {
        removeFromQueue(client.id);
        sendJson(ws, { type: 'queue_status', queued: false, queuing: matchQueue.length });
        broadcastStats();
        break;
      }

      case 'room_create': {
        if (typeof msg.name === 'string' && msg.name.trim()) client.name = msg.name.trim().slice(0, 20);
        if (typeof msg.heroId === 'string' && VALID_HEROES.has(msg.heroId)) {
          client.heroId = msg.heroId;
        }
        const bo = msg.bo === 3 ? 3 : 1;
        const mapId = VALID_MAPS.has(msg.mapId) ? msg.mapId : 'shibuya';
        removeFromQueue(client.id);
        leaveRoom(client);
        const code = genRoomCode();
        rooms.set(code, {
          code,
          hostId: client.id,
          guestId: null,
          bo,
          mapId,
          p1Wins: 0,
          p2Wins: 0,
          round: 1,
          createdAt: Date.now(),
          active: false,
          rematchVotes: new Set()
        });
        client.roomCode = code;
        client.side = 'p1';
        sendJson(ws, { type: 'room_created', roomCode: code, bo, mapId });
        broadcastStats();
        break;
      }

      case 'room_join': {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        if (typeof msg.name === 'string' && msg.name.trim()) client.name = msg.name.trim().slice(0, 20);
        if (typeof msg.heroId === 'string' && VALID_HEROES.has(msg.heroId)) {
          client.heroId = msg.heroId;
        }
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room_error', message: `Không tìm thấy phòng "${code}".` });
          break;
        }
        if (room.guestId || room.active) {
          sendJson(ws, { type: 'room_error', message: `Phòng "${code}" đã đủ 2 người.` });
          break;
        }
        if (room.hostId === client.id) {
          sendJson(ws, { type: 'room_error', message: 'Bạn đang ở trong phòng này rồi.' });
          break;
        }
        const host = clients.get(room.hostId);
        if (!host || host.ws.readyState !== 1) {
          rooms.delete(code);
          sendJson(ws, { type: 'room_error', message: 'Chủ phòng đã thoát.' });
          break;
        }
        removeFromQueue(client.id);
        leaveRoom(client);
        startDuelRoom(host, client, code, { bo: room.bo, mapId: room.mapId });
        break;
      }

      case 'room_leave': {
        removeFromQueue(client.id);
        leaveRoom(client, 'Đối thủ đã rời phòng.');
        break;
      }

      case 'state':
      case 'fx':
      case 'proj':
      case 'hit':
      case 'dodge':
      case 'burst':
      case 'chat': {
        const opp = getOpponent(client);
        if (opp) {
          msg.from = client.id;
          sendJson(opp.ws, msg);
        }
        break;
      }

      case 'ko': {
        const opp = getOpponent(client);
        if (opp) {
          msg.from = client.id;
          sendJson(opp.ws, msg);
        }
        // Coordinate synced BO3 next-round countdown from server so both players unlock at the EXACT same ms!
        if (client.roomCode) {
          const room = rooms.get(client.roomCode);
          if (room && room.bo === 3) {
            if (client.side === 'p1') room.p2Wins = (room.p2Wins || 0) + 1;
            else room.p1Wins = (room.p1Wins || 0) + 1;
            if (room.p1Wins < 2 && room.p2Wins < 2) {
              room.round = (room.round || 1) + 1;
              setTimeout(() => {
                if (!rooms.has(room.code)) return;
                const h = clients.get(room.hostId);
                const g = clients.get(room.guestId);
                if (h && g) {
                  armRoomReadyHandshake(room, 3000);
                  const rPayload = { type: 'round_next', round: room.round, p1Wins: room.p1Wins, p2Wins: room.p2Wins };
                  sendJson(h.ws, rPayload);
                  sendJson(g.ws, rPayload);
                }
              }, 2200);
            }
          }
        }
        break;
      }

      case 'rematch': {
        if (!client.roomCode) break;
        const room = rooms.get(client.roomCode);
        if (!room) break;
        room.rematchVotes.add(client.id);
        const opp = getOpponent(client);
        if (opp) {
          sendJson(opp.ws, { type: 'rematch_request', fromName: client.name });
        }
        if (room.rematchVotes.size >= 2 && opp) {
          room.rematchVotes.clear();
          room.p1Wins = 0; room.p2Wins = 0; room.round = 1;
          const host = clients.get(room.hostId);
          const guest = clients.get(room.guestId);
          if (host && guest) {
            armRoomReadyHandshake(room, 3500);
            const seed = Date.now();
            sendJson(host.ws, { type: 'rematch_start', seed, bo: room.bo, mapId: room.mapId });
            sendJson(guest.ws, { type: 'rematch_start', seed, bo: room.bo, mapId: room.mapId });
          }
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    removeFromQueue(client.id);
    leaveRoom(client, 'Đối thủ đã mất kết nối.');
    clients.delete(client.id);
    broadcastStats();
  });

  ws.on('error', () => {
    removeFromQueue(client.id);
    leaveRoom(client, 'Kết nối đối thủ bị gián đoạn.');
    clients.delete(client.id);
  });
});

// Cleanup stale zombie connections every 15s
setInterval(() => {
  const now = Date.now();
  for (const [id, c] of clients.entries()) {
    if (now - c.lastPing > 45000 || c.ws.readyState > 1) {
      try { c.ws.terminate(); } catch (_) {}
      removeFromQueue(id);
      leaveRoom(c, 'Đối thủ mất kết nối.');
      clients.delete(id);
    }
  }
}, 15000);

server.listen(PORT, '0.0.0.0', () => {
  const lan = getLanIp();
  console.log(`=======================================================`);
  console.log(`  AETHER BLADE 3D - GENSHIN-STYLE ONLINE PVP SERVER`);
  console.log(`  Local : http://localhost:${PORT}/`);
  console.log(`  LAN   : http://${lan}:${PORT}/`);
  console.log(`  WS    : ws://${lan}:${PORT}/ws/duel`);
  console.log(`=======================================================`);
});
