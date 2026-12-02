import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  SEED_USER,
  INITIAL_LABS,
  INITIAL_LOGS,
  INITIAL_RULES,
  INITIAL_ALERTS,
  INITIAL_HISTORY,
  INITIAL_MITRE,
  INITIAL_REPORTS,
} from './seed.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const clone = (val) => JSON.parse(JSON.stringify(val));

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function buildDefaultDb(existingUsers) {
  const defaultUsers = [
    {
      ...SEED_USER,
      passwordHash: hashPassword('purplelab123'),
    },
  ];
  return {
    users: existingUsers && existingUsers.length > 0 ? existingUsers : defaultUsers,
    labs: clone(INITIAL_LABS),
    logs: clone(INITIAL_LOGS),
    rules: clone(INITIAL_RULES),
    alerts: clone(INITIAL_ALERTS),
    history: clone(INITIAL_HISTORY),
    mitre: clone(INITIAL_MITRE),
    reports: clone(INITIAL_REPORTS),
  };
}

let state = null;

export function loadDb() {
  if (state) return state;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      state = JSON.parse(raw);
      return state;
    } catch {
      // Corrupt db file: regenerate clean seed
    }
  }
  state = buildDefaultDb();
  saveDb(state);
  return state;
}

export function saveDb(nextState = state) {
  state = nextState;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function resetDb() {
  const current = loadDb();
  const next = buildDefaultDb(current.users);
  saveDb(next);
  return next;
}
