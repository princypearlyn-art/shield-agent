#!/usr/bin/env node
/**
 * Unified S.H.I.E.L.D. AI Full-Stack Runner
 * - Starts (or safely reuses) the FastAPI backend on port 8010 (or next free port if busy)
 * - Confirms the backend & database (MongoDB or SQLite) are reachable via /api/health
 * - Starts the Vite frontend dev server with VITE_BACKEND_URL wired to the live backend port
 */
import fs from 'fs';
import http from 'http';
import net from 'net';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');

const args = new Set(process.argv.slice(2));
const BACKEND_ONLY = args.has('--backend-only');
const PROD_MODE = args.has('--prod');
const CHECK_ONLY = args.has('--check');

const DEFAULT_BACKEND_PORT = Number(process.env.BACKEND_PORT || process.env.PORT || 8010);
const FRONTEND_PORT = Number(process.env.FRONTEND_PORT || 5173);

function resolvePython() {
  if (process.env.SHIELD_PYTHON && fs.existsSync(process.env.SHIELD_PYTHON)) {
    return process.env.SHIELD_PYTHON;
  }
  const winVenv = path.join(ROOT_DIR, '.venv', 'Scripts', 'python.exe');
  if (fs.existsSync(winVenv)) return winVenv;
  const posixVenv = path.join(ROOT_DIR, '.venv', 'bin', 'python');
  if (fs.existsSync(posixVenv)) return posixVenv;
  return process.platform === 'win32' ? 'python' : 'python3';
}

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(600);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

function probeShieldHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port, path: '/api/health', timeout: 1500 },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            resolve({
              ok: res.statusCode === 200 && (parsed.service === 'shield-agent-backend' || parsed.status === 'ok'),
              statusCode: res.statusCode,
              payload: parsed,
            });
          } catch {
            resolve({ ok: false, statusCode: res.statusCode, payload: null });
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, statusCode: 0, payload: null });
    });
    req.on('error', () => {
      resolve({ ok: false, statusCode: 0, payload: null });
    });
  });
}

async function findFreePort(startPort, maxAttempts = 25) {
  for (let p = startPort + 1; p <= startPort + maxAttempts; p++) {
    if (!(await isPortOpen(p))) return p;
  }
  throw new Error(`No free port available between ${startPort + 1} and ${startPort + maxAttempts}.`);
}

function pipePrefixed(stream, prefix, target) {
  if (!stream) return;
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) target.write(`${prefix} ${buffer}\n`);
  });
}

async function waitForBackendReady(port, backendProc, timeoutMs = 60000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (backendProc && backendProc.exitCode !== null) {
      throw new Error(`Backend exited unexpectedly with code ${backendProc.exitCode}.`);
    }
    const probe = await probeShieldHealth(port);
    if (probe.ok && probe.payload?.ready !== false && probe.payload?.database?.reachable !== false) {
      return probe.payload;
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for S.H.I.E.L.D. backend & database on http://127.0.0.1:${port}/api/health.`);
}

async function main() {
  const pythonBin = resolvePython();
  let backendPort = DEFAULT_BACKEND_PORT;
  let backendProc = null;
  let frontendProc = null;
  let shuttingDown = false;

  const cleanup = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (frontendProc && frontendProc.exitCode === null) {
      try { frontendProc.kill('SIGTERM'); } catch {}
    }
    if (backendProc && backendProc.exitCode === null) {
      try { backendProc.kill('SIGTERM'); } catch {}
    }
  };

  process.on('SIGINT', () => {
    cleanup();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(0);
  });

  // 1. Check whether the backend is already running on the target port
  const portBusy = await isPortOpen(backendPort);
  let healthPayload = null;

  if (portBusy) {
    const probe = await probeShieldHealth(backendPort);
    if (probe.ok) {
      healthPayload = probe.payload;
      const dbEngine = healthPayload?.database?.engine || 'verified';
      console.log(
        `[SHIELD] Backend is already running on http://127.0.0.1:${backendPort} (database: ${dbEngine}) — reusing existing process.`
      );
    } else {
      const freePort = await findFreePort(backendPort);
      console.log(
        `[SHIELD] Port ${backendPort} is occupied by another app; starting S.H.I.E.L.D. backend on port ${freePort} instead.`
      );
      backendPort = freePort;
    }
  }

  // 2. Spawn the FastAPI backend if it isn't already running
  if (!healthPayload) {
    console.log(`[SHIELD] Starting FastAPI backend on http://127.0.0.1:${backendPort} using ${pythonBin}...`);
    backendProc = spawn(pythonBin, ['main.py'], {
      cwd: BACKEND_DIR,
      env: {
        ...process.env,
        PORT: String(backendPort),
        SHIELD_AUTO_PORT: 'false',
        PYTHONUNBUFFERED: '1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    pipePrefixed(backendProc.stdout, '[backend]', process.stdout);
    pipePrefixed(backendProc.stderr, '[backend]', process.stderr);

    try {
      healthPayload = await waitForBackendReady(backendPort, backendProc);
    } catch (err) {
      cleanup();
      throw err;
    }
    const dbInfo = healthPayload?.database || {};
    console.log(
      `[SHIELD] Backend ready at http://127.0.0.1:${backendPort} | Database: ${dbInfo.engine || 'ok'} (${dbInfo.database || 'connected'})`
    );
  }

  if (CHECK_ONLY) {
    console.log('[SHIELD] Startup check passed. Stopping temporary backend process.');
    cleanup();
    process.exit(0);
  }

  if (BACKEND_ONLY || PROD_MODE) {
    console.log(`[SHIELD] Web UI + API available at http://localhost:${backendPort}`);
    if (!backendProc) {
      console.log('[SHIELD] Using already-running backend instance.');
      return;
    }
    backendProc.on('exit', (code) => process.exit(code ?? 0));
    return;
  }

  // 3. Start Vite dev server proxied directly to the live backend port
  const viteBin = path.join(FRONTEND_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    cleanup();
    console.error('[SHIELD] Frontend dependencies not found. Run: npm --prefix frontend install');
    process.exit(1);
  }

  const backendTarget = `http://127.0.0.1:${backendPort}`;
  console.log(`[SHIELD] Starting Vite frontend on http://localhost:${FRONTEND_PORT} -> proxy ${backendTarget}`);
  frontendProc = spawn(process.execPath, [viteBin, '--port', String(FRONTEND_PORT)], {
    cwd: FRONTEND_DIR,
    env: {
      ...process.env,
      BACKEND_PORT: String(backendPort),
      VITE_BACKEND_URL: backendTarget,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  pipePrefixed(frontendProc.stdout, '[frontend]', process.stdout);
  pipePrefixed(frontendProc.stderr, '[frontend]', process.stderr);

  frontendProc.on('exit', (code) => {
    cleanup();
    process.exit(code ?? 0);
  });

  if (backendProc) {
    backendProc.on('exit', (code) => {
      if (!shuttingDown) {
        console.error(`[SHIELD] Backend stopped unexpectedly (exit code ${code}).`);
        cleanup();
        process.exit(code ?? 1);
      }
    });
  }
}

main().catch((err) => {
  console.error(`[SHIELD] Startup error: ${err.message}`);
  process.exit(1);
});
