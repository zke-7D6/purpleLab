import http from 'node:http';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { ATTACK_SCENARIOS } from './seed.mjs';
import { loadDb, saveDb, resetDb, hashPassword, verifyPassword } from './store.mjs';
import { findMatchingRules, findMatchingLogs } from './sigmaEngine.mjs';

const PORT = Number(process.env.PORT || 8000);
const JWT_SECRET = process.env.JWT_SECRET || 'purplelab_dev_secret_change_in_prod';
const TOKEN_TTL_SECONDS = 60 * 60 * 24;

let dockerAvailable = false;
execFile('docker', ['info', '--format', '{{.ServerVersion}}'], { timeout: 1500 }, (err) => {
  dockerAvailable = !err;
});

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function signToken(user) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
    })
  );
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function sanitizeUser(user) {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function buildScenarioLog(scenario, lab) {
  const now = new Date();
  const ts = now.toISOString().replace('T', ' ').substring(0, 19);
  const utc = now.toUTCString();

  const presets = {
    atk_sqli: {
      method: 'POST',
      path: "/rest/user/login?email=' OR 1=1 --",
      status: 200,
      size: 832,
      ua: 'sqlmap/1.7.8#stable',
      level: 'ERROR',
      ioc: 'Boolean-based SQL injection payload and sqlmap user-agent observed against login endpoint.',
    },
    atk_xss: {
      method: 'POST',
      path: '/api/Feedbacks/?comment=<iframe src="javascript:alert(document.cookie)">',
      status: 201,
      size: 284,
      ua: 'curl/8.1.2',
      level: 'WARN',
      ioc: 'Stored XSS iframe/javascript payload submitted to feedback API.',
    },
    atk_bruteforce: {
      method: 'POST',
      path: '/login.php',
      status: 302,
      size: 0,
      ua: 'Mozilla/4.0 (Hydra)',
      level: 'ERROR',
      ioc: 'High-rate Hydra brute force succeeded with 302 redirect on /login.php.',
    },
    atk_traversal: {
      method: 'GET',
      path: '/vulnerabilities/fi/?page=../../../../etc/passwd',
      status: 200,
      size: 1247,
      ua: 'curl/8.1.2',
      level: 'ERROR',
      ioc: 'Directory traversal sequence (../) accessed /etc/passwd on target container.',
    },
    atk_idor: {
      method: 'GET',
      path: '/WebGoat/IDOR/profile/2342388',
      status: 200,
      size: 142,
      ua: 'Fuzz Faster U Fool (ffuf/2.1.0)',
      level: 'WARN',
      ioc: 'Sequential IDOR enumeration detected on WebGoat profile API from ffuf.',
    },
    atk_jwt: {
      method: 'POST',
      path: '/WebGoat/JWT/final/delete?alg=none&token=eyJhbGciOiJub25lIn0.eyJhZG1pbiI6InRydWUifQ.',
      status: 200,
      size: 94,
      ua: 'jwt_tool/2.2.6',
      level: 'ERROR',
      ioc: 'Unsigned JWT token (alg=none) accepted by administrative endpoint.',
    },
  };

  const p = presets[scenario.id] || {
    method: 'POST',
    path: '/exploit',
    status: 200,
    size: 512,
    ua: 'PurpleLab/1.0',
    level: 'ERROR',
    ioc: `Simulated ${scenario.title} executed by PurpleLab engine`,
  };

  return {
    id: `log_${Date.now()}`,
    timestamp: ts,
    labId: lab.id,
    sourceIp: '172.18.0.1',
    rawLine: `172.18.0.1 - - [${utc}] "${p.method} ${p.path} HTTP/1.1" ${p.status} ${p.size} "-" "${p.ua}"`,
    requestMethod: p.method,
    requestPath: p.path,
    statusCode: p.status,
    responseSize: p.size,
    userAgent: p.ua,
    logLevel: p.level,
    isMalicious: true,
    iocAnnotation: p.ioc,
  };
}

function requireAuth(req, db) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const decoded = verifyToken(token);
  if (!decoded) return null;
  const user = db.users.find((u) => u.id === decoded.sub);
  return user || null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    });
    return res.end();
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const db = loadDb();

  try {
    // Public health endpoint
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        status: 'ok',
        mode: 'backend',
        dockerAvailable,
        timestamp: new Date().toISOString(),
      });
    }

    // Auth endpoints
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) {
        return sendJson(res, 400, { detail: 'Email and password are required.' });
      }
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { detail: 'Invalid email or password.' });
      }
      const token = signToken(user);
      return sendJson(res, 200, { token, user: sanitizeUser(user) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/demo') {
      const user = db.users[0];
      if (!user) return sendJson(res, 500, { detail: 'Demo user not initialized.' });
      const token = signToken(user);
      return sendJson(res, 200, { token, user: sanitizeUser(user) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/register') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!name || !email || password.length < 6) {
        return sendJson(res, 400, { detail: 'Name, valid email, and a password of at least 6 characters are required.' });
      }
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return sendJson(res, 409, { detail: 'An account with this email already exists.' });
      }

      const newUser = {
        id: `usr_${Date.now()}`,
        name,
        email,
        role: 'analyst',
        passwordHash: hashPassword(password),
      };
      db.users.push(newUser);
      saveDb(db);
      const token = signToken(newUser);
      return sendJson(res, 201, { token, user: sanitizeUser(newUser) });
    }

    // Protected routes
    const authedUser = requireAuth(req, db);
    if (!authedUser) {
      return sendJson(res, 401, { detail: 'Authentication required. Please sign in.' });
    }

    if (req.method === 'GET' && pathname === '/api/auth/me') {
      return sendJson(res, 200, { user: sanitizeUser(authedUser) });
    }

    // Labs
    if (req.method === 'GET' && pathname === '/api/labs') {
      return sendJson(res, 200, db.labs);
    }

    const labActionMatch = pathname.match(/^\/api\/labs\/([^/]+)\/(start|stop|reset)$/);
    if (req.method === 'POST' && labActionMatch) {
      const [, labId, action] = labActionMatch;
      const lab = db.labs.find((l) => l.id === labId);
      if (!lab) return sendJson(res, 404, { detail: `Lab "${labId}" not found.` });

      if (action === 'start') {
        lab.status = 'RUNNING';
        lab.cpuUsage = Math.round((Math.random() * 12 + 3) * 10) / 10;
        lab.memoryUsage = Math.round(Math.random() * 100 + 100);
        lab.uptime = '0m';
      } else if (action === 'stop') {
        lab.status = 'STOPPED';
        lab.cpuUsage = 0;
        lab.memoryUsage = 0;
        lab.uptime = '—';
      } else {
        lab.status = 'RUNNING';
        lab.cpuUsage = 5;
        lab.memoryUsage = 150;
        lab.uptime = '0m';
      }
      saveDb(db);
      return sendJson(res, 200, lab);
    }

    // Scenarios
    if (req.method === 'GET' && pathname === '/api/scenarios') {
      return sendJson(res, 200, ATTACK_SCENARIOS);
    }

    // Execute attack + real Sigma evaluation
    if (req.method === 'POST' && pathname === '/api/attacks/execute') {
      const body = await readJsonBody(req);
      const scenarioId = String(body.scenarioId || '');
      const scenario = ATTACK_SCENARIOS.find((s) => s.id === scenarioId);
      if (!scenario) {
        return sendJson(res, 404, { detail: `Attack scenario "${scenarioId}" not found.` });
      }
      const lab = db.labs.find((l) => l.id === scenario.targetLabId);
      if (!lab) {
        return sendJson(res, 404, { detail: `Target lab "${scenario.targetLabId}" not found.` });
      }
      if (lab.status !== 'RUNNING') {
        return sendJson(res, 409, {
          detail: `Target lab "${lab.name}" (${lab.containerName}) is ${lab.status.toLowerCase()}. Start the lab before executing this simulation.`,
        });
      }

      const newLog = buildScenarioLog(scenario, lab);
      db.logs.unshift(newLog);

      const matchedRules = findMatchingRules(db.rules, newLog, true);
      let newAlert = null;

      if (matchedRules.length > 0) {
        const primaryRule = matchedRules[0];
        matchedRules.forEach((r) => {
          r.hitCount = (r.hitCount || 0) + 1;
        });
        newAlert = {
          id: `alt_${Date.now()}`,
          timestamp: newLog.timestamp,
          ruleId: primaryRule.id,
          ruleTitle: primaryRule.title,
          severity: primaryRule.severity,
          labId: lab.id,
          labName: lab.name,
          sourceIp: newLog.sourceIp,
          targetPath: newLog.requestPath,
          mitreTactic: scenario.mitreTactic,
          mitreTechniqueId: scenario.mitreTechniqueId,
          mitreTechniqueName: scenario.mitreTechniqueName,
          matchedLogLine: newLog.rawLine,
          scenarioId: scenario.id,
          status: 'new',
        };
        db.alerts.unshift(newAlert);
      }

      const tech = db.mitre.find((m) => m.id === scenario.mitreTechniqueId);
      if (tech) {
        tech.attackCount = (tech.attackCount || 0) + 1;
        tech.platformCoverage = true;
      }

      const result = {
        id: `res_${Date.now()}`,
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        timestamp: newLog.timestamp,
        status: 'SUCCESS',
        durationSeconds: scenario.attackPhases.reduce((acc, p) => acc + p.duration, 0),
        logsGenerated: Math.floor(Math.random() * 10) + 5,
        alertsTriggered: matchedRules.length,
        mitreTechniqueId: scenario.mitreTechniqueId,
        mitreTechniqueName: scenario.mitreTechniqueName,
        labName: lab.name,
        terminalOutput: scenario.attackPhases[scenario.attackPhases.length - 1].terminalOutput,
        lessonsLearned:
          matchedRules.length > 0
            ? `Detected by "${matchedRules[0].title}". Review defensive countermeasures for ${scenario.title} to harden the target.`
            : `Attack succeeded UNDETECTED because the matching Sigma rule is currently disabled. Re-enable detection rules in Detection Engine and re-run.`,
      };

      db.history.unshift(result);
      saveDb(db);
      return sendJson(res, 200, { result, newAlert });
    }

    // Logs
    if (req.method === 'GET' && pathname === '/api/logs') {
      const labId = url.searchParams.get('lab_id');
      const level = url.searchParams.get('level');
      const search = url.searchParams.get('search');

      let items = [...db.logs];
      if (labId && labId !== 'ALL') items = items.filter((l) => l.labId === labId);
      if (level && level !== 'ALL') items = items.filter((l) => l.logLevel === level);
      if (search) {
        const q = search.toLowerCase();
        items = items.filter(
          (l) =>
            l.rawLine.toLowerCase().includes(q) ||
            l.requestPath.toLowerCase().includes(q) ||
            (l.iocAnnotation || '').toLowerCase().includes(q)
        );
      }
      return sendJson(res, 200, items);
    }

    // Rules
    if (req.method === 'GET' && pathname === '/api/rules') {
      return sendJson(res, 200, db.rules);
    }

    const ruleToggleMatch = pathname.match(/^\/api\/rules\/([^/]+)\/toggle$/);
    if (req.method === 'POST' && ruleToggleMatch) {
      const rule = db.rules.find((r) => r.id === ruleToggleMatch[1]);
      if (!rule) return sendJson(res, 404, { detail: 'Detection rule not found.' });
      rule.enabled = !rule.enabled;
      const tech = db.mitre.find((m) => m.id === rule.mitreTechniqueId);
      if (tech) {
        const activeRules = db.rules.filter((r) => r.mitreTechniqueId === tech.id && r.enabled).length;
        tech.ruleCount = activeRules;
      }
      saveDb(db);
      return sendJson(res, 200, rule);
    }

    const ruleTestMatch = pathname.match(/^\/api\/rules\/([^/]+)\/test$/);
    if (req.method === 'POST' && ruleTestMatch) {
      const rule = db.rules.find((r) => r.id === ruleTestMatch[1]);
      if (!rule) return sendJson(res, 404, { detail: 'Detection rule not found.' });
      const matchedLogs = findMatchingLogs(rule, db.logs);
      return sendJson(res, 200, {
        ruleId: rule.id,
        matchedCount: matchedLogs.length,
        matchedLogs,
      });
    }

    // Alerts
    if (req.method === 'GET' && pathname === '/api/alerts') {
      return sendJson(res, 200, db.alerts);
    }

    const alertPatchMatch = pathname.match(/^\/api\/alerts\/([^/]+)$/);
    if (req.method === 'PATCH' && alertPatchMatch) {
      const body = await readJsonBody(req);
      const validStatuses = ['new', 'investigating', 'resolved', 'false_positive'];
      if (!validStatuses.includes(body.status)) {
        return sendJson(res, 400, { detail: 'Invalid alert status.' });
      }
      const alert = db.alerts.find((a) => a.id === alertPatchMatch[1]);
      if (!alert) return sendJson(res, 404, { detail: 'Alert not found.' });
      alert.status = body.status;
      saveDb(db);
      return sendJson(res, 200, alert);
    }

    // MITRE
    if (req.method === 'GET' && pathname === '/api/mitre') {
      return sendJson(res, 200, db.mitre);
    }

    // History
    if (req.method === 'GET' && pathname === '/api/history') {
      return sendJson(res, 200, db.history);
    }

    // Reports
    if (req.method === 'GET' && pathname === '/api/reports') {
      return sendJson(res, 200, db.reports);
    }

    if (req.method === 'POST' && pathname === '/api/reports') {
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      const dateRange = String(body.dateRange || '').trim() || 'Current Period';
      if (!title) return sendJson(res, 400, { detail: 'Report title is required.' });

      const detectedSimulations = db.history.filter((h) => h.alertsTriggered > 0).length;
      const detectionRate =
        db.history.length > 0
          ? Math.min(100, Math.round((detectedSimulations / db.history.length) * 100))
          : 0;

      const report = {
        id: `rep_${Date.now()}`,
        title,
        generatedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
        dateRange,
        totalSimulations: db.history.length,
        successfulExploits: db.history.filter((h) => h.status === 'SUCCESS').length,
        alertsGenerated: db.alerts.length,
        detectionRate,
        findings: [
          `${db.history.length} attack simulation(s) executed with ${db.alerts.length} detection alert(s) logged (${detectionRate}% simulation coverage).`,
          `${db.rules.filter((r) => r.enabled).length} of ${db.rules.length} Sigma detection rules are currently enabled.`,
        ],
        recommendations: [
          'Ensure all Sigma detection rules are enabled before running regression exercises.',
          'Review unresolved CRITICAL and HIGH alerts in the Detection Engine triage queue.',
        ],
        summary: `Assessment covering ${db.history.length} attack simulation(s) across ${db.labs.length} lab environments.`,
      };
      db.reports.unshift(report);
      saveDb(db);
      return sendJson(res, 201, report);
    }

    // Reset demo workspace
    if (req.method === 'POST' && pathname === '/api/demo/reset') {
      resetDb();
      return sendJson(res, 200, { status: 'reset' });
    }

    return sendJson(res, 404, { detail: `Endpoint not found: ${req.method} ${pathname}` });
  } catch (err) {
    return sendJson(res, 500, { detail: err instanceof Error ? err.message : 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`PurpleLab API server listening on http://localhost:${PORT}`);
});
