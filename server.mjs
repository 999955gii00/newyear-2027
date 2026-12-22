#!/usr/bin/env node
/**
 * 新岁序开 · 2027 — 共享心愿墙服务
 *
 * 零依赖 Node.js 服务：托管本目录的静态页面，并提供 /api/wishes 共享接口。
 * 运行：node server.mjs      （默认 http://localhost:8787）
 * 数据：data/wishes.json     （首次有人写心愿时自动创建，请自行定期备份）
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'wishes.json');

const portArgIndex = process.argv.indexOf('--port');
const PORT = Number(process.env.PORT || (portArgIndex >= 0 ? process.argv[portArgIndex + 1] : 8787)) || 8787;
const HOST = process.env.HOST || '0.0.0.0';

const MAX_WISHES = 300;
const MAX_BODY_BYTES = 4096;
const RATE_LIMIT = 12;
const RATE_WINDOW_MS = 60_000;
const WISH_LIMIT = 60;
const NAME_LIMIT = 12;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

/* ───────────── Data store ───────────── */

let wishes = [];
let persistChain = Promise.resolve();

function isValidStoredWish(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.name === 'string' &&
    typeof item.text === 'string' &&
    typeof item.date === 'string' &&
    typeof item.createdAt === 'string' &&
    typeof item.tokenHash === 'string' &&
    /^[a-f0-9]{64}$/.test(item.tokenHash)
  );
}

function loadWishes() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.wishes)) {
      wishes = parsed.wishes.filter(isValidStoredWish).slice(0, MAX_WISHES);
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('[wishes] 读取 data/wishes.json 失败，暂以空墙启动：', error.message);
    }
  }
}

function persistWishes() {
  const payload = JSON.stringify({ updatedAt: new Date().toISOString(), wishes }, null, 2);
  persistChain = persistChain
    .catch(() => {})
    .then(async () => {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
      const tempFile = `${DATA_FILE}.${process.pid}.tmp`;
      await fs.promises.writeFile(tempFile, payload, 'utf8');
      await fs.promises.rename(tempFile, DATA_FILE);
    });
  return persistChain;
}

function publicWish(wish) {
  return {
    id: wish.id,
    name: wish.name,
    text: wish.text,
    date: wish.date,
    createdAt: wish.createdAt,
  };
}

/* ───────────── Validation & helpers ───────────── */

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function cleanSingleLine(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function validateWishInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw httpError(400, '心愿内容格式不正确。');
  }
  const text = cleanSingleLine(body.text);
  if (!text) throw httpError(400, '心愿不能为空，写一句想对未来说的话吧。');
  if (text.length > WISH_LIMIT) throw httpError(400, `心愿最多 ${WISH_LIMIT} 个字。`);
  const name = cleanSingleLine(body.name).slice(0, NAME_LIMIT) || '匿名旅人';
  return { name, text };
}

function formatBeijingDate(date) {
  return new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10).replace(/-/g, '.');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function getClientIp(request) {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return (request.socket.remoteAddress || 'unknown').replace(/^::ffff:/, '');
}

const rateBuckets = new Map();

function allowPost(ip) {
  const now = Date.now();
  const recent = (rateBuckets.get(ip) || []).filter((stamp) => now - stamp < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    rateBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  if (rateBuckets.size > 1000) {
    for (const [key, list] of rateBuckets) {
      if (!list.some((stamp) => now - stamp < RATE_WINDOW_MS)) rateBuckets.delete(key);
    }
  }
  return true;
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let settled = false;
    const chunks = [];
    request.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        reject(httpError(413, '提交的内容太长了。'));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (settled) return;
      settled = true;
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (error) {
        reject(httpError(400, '提交的内容格式不正确。'));
      }
    });
    request.on('error', (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
  });
}

/* ───────────── HTTP helpers ───────────── */

function sendJson(response, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(body);
}

function resolvePublicFile(pathname) {
  if (pathname === '/' || pathname === '') return path.join(ROOT, 'index.html');
  if (
    pathname === '/server.mjs' ||
    pathname === '/start-shared-wall.bat' ||
    pathname === '/data' ||
    pathname.startsWith('/data/')
  ) {
    return null;
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (error) {
    return undefined;
  }
  if (decoded.includes('\0')) return null;
  const resolved = path.resolve(ROOT, `.${decoded}`);
  if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) return null;
  return resolved;
}

async function serveStatic(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }
  const filePath = resolvePublicFile(pathname);
  if (filePath === undefined) {
    sendJson(response, 400, { error: 'Bad request' });
    return;
  }
  if (!filePath) {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }
  let stat;
  try {
    stat = await fs.promises.stat(filePath);
  } catch (error) {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }
  if (!stat.isFile()) {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };
  response.writeHead(200, headers);
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => response.destroy());
  stream.pipe(response);
}

/* ───────────── API ───────────── */

async function handleWishCollection(request, response) {
  if (request.method === 'GET') {
    sendJson(response, 200, {
      ok: true,
      wishes: wishes.map(publicWish),
      total: wishes.length,
      serverTime: new Date().toISOString(),
    });
    return;
  }

  if (request.method === 'POST') {
    const ip = getClientIp(request);
    if (!allowPost(ip)) {
      sendJson(response, 429, { error: '挂得有点快，稍等片刻再写下一张心愿吧。' });
      return;
    }
    const body = await readJsonBody(request);
    const input = validateWishInput(body);
    const now = new Date();
    const id = `wish_${now.getTime().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
    const deleteToken = crypto.randomBytes(24).toString('base64url');
    const record = {
      id,
      name: input.name,
      text: input.text,
      date: formatBeijingDate(now),
      createdAt: now.toISOString(),
      tokenHash: hashToken(deleteToken),
    };
    wishes.unshift(record);
    if (wishes.length > MAX_WISHES) wishes.length = MAX_WISHES;
    try {
      await persistWishes();
    } catch (error) {
      const index = wishes.indexOf(record);
      if (index >= 0) wishes.splice(index, 1);
      throw error;
    }
    sendJson(response, 201, {
      ok: true,
      wish: publicWish(record),
      deleteToken,
      total: wishes.length,
    });
    return;
  }

  response.setHeader('Allow', 'GET, POST');
  sendJson(response, 405, { error: 'Method not allowed' });
}

async function handleWishDelete(request, response, pathname) {
  if (request.method !== 'DELETE') {
    response.setHeader('Allow', 'DELETE');
    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }
  let id;
  try {
    id = decodeURIComponent(pathname.slice('/api/wishes/'.length));
  } catch (error) {
    sendJson(response, 400, { error: '心愿编号不正确。' });
    return;
  }
  if (!id) {
    sendJson(response, 400, { error: '心愿编号不正确。' });
    return;
  }
  const body = await readJsonBody(request);
  const token = typeof body.token === 'string' ? body.token : '';
  const index = wishes.findIndex((wish) => wish.id === id);
  if (index < 0) {
    sendJson(response, 404, { error: '这条心愿已经不在墙上了。' });
    return;
  }
  const stored = wishes[index].tokenHash;
  const supplied = token ? hashToken(token) : '';
  let allowed = false;
  if (stored && supplied && supplied.length === stored.length) {
    allowed = crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(stored));
  }
  if (!allowed) {
    sendJson(response, 403, { error: '只有写下这张心愿的人才能删除它。' });
    return;
  }
  wishes.splice(index, 1);
  await persistWishes();
  sendJson(response, 200, { ok: true, total: wishes.length });
}

async function handleRequest(request, response) {
  let url;
  try {
    url = new URL(request.url, 'http://localhost');
  } catch (error) {
    sendJson(response, 400, { error: 'Bad request' });
    return;
  }
  const { pathname } = url;

  if (pathname === '/api/health') {
    sendJson(response, 200, { ok: true, wishes: wishes.length, time: new Date().toISOString() });
    return;
  }
  if (pathname === '/api/wishes') {
    await handleWishCollection(request, response);
    return;
  }
  if (pathname.startsWith('/api/wishes/')) {
    await handleWishDelete(request, response, pathname);
    return;
  }
  if (pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: '接口不存在。' });
    return;
  }
  await serveStatic(request, response, pathname);
}

/* ───────────── Start ───────────── */

loadWishes();

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    const status = error && error.status ? error.status : 500;
    if (!response.headersSent) {
      sendJson(response, status, {
        error: status === 500 ? '服务器开小差了，请稍后再试。' : error.message,
      });
    } else {
      response.end();
    }
    if (status === 500) console.error('[wishes] 请求处理失败：', error);
  });
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`端口 ${PORT} 已被占用。请关闭占用该端口的程序，或用 PORT=另一个端口 重新启动。`);
  } else {
    console.error('服务器启动失败：', error.message);
  }
  process.exit(1);
});

function openBrowser(url) {
  try {
    let child;
    if (process.platform === 'win32') {
      child = spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true });
    } else if (process.platform === 'darwin') {
      child = spawn('open', [url], { detached: true, stdio: 'ignore' });
    } else {
      child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
    }
    child.on('error', () => {});
    child.unref();
  } catch (error) {
    /* 打不开浏览器时，用户仍可手动访问终端打印的地址 */
  }
}

server.listen(PORT, HOST, () => {
  const localUrl = `http://localhost:${PORT}/`;
  console.log('\n  新岁序开 · 2027｜共享心愿墙服务已启动');
  console.log(`  本机访问   ${localUrl}`);
  if (HOST !== '127.0.0.1' && HOST !== 'localhost') {
    const lanUrls = [];
    const interfaces = os.networkInterfaces();
    Object.values(interfaces).forEach((entries) => {
      (entries || []).forEach((entry) => {
        if (entry.family === 'IPv4' && !entry.internal) lanUrls.push(`http://${entry.address}:${PORT}/`);
      });
    });
    if (lanUrls.length) {
      console.log('  同一 Wi-Fi 下的朋友可打开：');
      lanUrls.forEach((url) => console.log(`  ${url}`));
    }
  }
  console.log('\n  所有心愿会保存在 data/wishes.json；按 Ctrl+C 停止服务。\n');
  if (process.argv.includes('--open') || process.argv.includes('-o')) openBrowser(localUrl);
});
