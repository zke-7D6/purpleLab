import type {
  Lab,
  AttackScenario,
  LogEntry,
  DetectionRule,
  Alert,
  AlertStatus,
  AttackResult,
  Report,
  User,
  MitreTechnique,
  RuleTestResult,
} from '../types';
import {
  initialLabs,
  attackScenarios,
  initialLogs,
  initialRules,
  initialAlerts,
  attackHistory,
  mitreTechniquesList,
  mockReports,
  currentUser,
} from './mockData';
import { findMatchingRules, findMatchingLogs } from './sigmaMatcher';
import { apiClient, type HealthStatus } from './api';

const STORAGE_KEY = 'purplelab_sandbox_state_v2';
const delay = (ms: number) => new Promise(r => setTimeout(r, ms));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

interface SandboxState {
  labs: Lab[];
  logs: LogEntry[];
  rules: DetectionRule[];
  alerts: Alert[];
  history: AttackResult[];
  mitre: MitreTechnique[];
  reports: Report[];
}

function buildScenarioLog(scenario: AttackScenario, lab: Lab): LogEntry {
  const now = new Date();
  const ts = now.toISOString().replace('T', ' ').substring(0, 19);
  const utc = now.toUTCString();

  const presets: Record<string, {
    method: string;
    path: string;
    status: number;
    size: number;
    ua: string;
    level: LogEntry['logLevel'];
    ioc: string;
  }> = {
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
    level: 'ERROR' as const,
    ioc: `Simulated ${scenario.title} attack executed by PurpleLab engine`,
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

class HybridPurpleLabService {
  private backendMode: 'api' | 'sandbox' = 'sandbox';
  private health: HealthStatus | null = null;
  private initialized = false;
  private state: SandboxState;

  constructor() {
    this.state = this.loadSandboxState();
  }

  private defaultState(): SandboxState {
    return {
      labs: clone(initialLabs),
      logs: clone(initialLogs),
      rules: clone(initialRules),
      alerts: clone(initialAlerts),
      history: clone(attackHistory),
      mitre: clone(mitreTechniquesList),
      reports: clone(mockReports),
    };
  }

  private loadSandboxState(): SandboxState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SandboxState>;
        if (parsed.labs && parsed.rules && parsed.alerts && parsed.history) {
          return {
            labs: parsed.labs,
            logs: parsed.logs || clone(initialLogs),
            rules: parsed.rules,
            alerts: parsed.alerts,
            history: parsed.history,
            mitre: parsed.mitre || clone(mitreTechniquesList),
            reports: parsed.reports || clone(mockReports),
          };
        }
      }
    } catch {
      // Ignore invalid localStorage state
    }
    return this.defaultState();
  }

  private saveSandboxState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota errors
    }
  }

  async initConnection(): Promise<'api' | 'sandbox'> {
    if (this.initialized) return this.backendMode;
    this.health = await apiClient.checkHealth();
    this.backendMode = this.health ? 'api' : 'sandbox';
    this.initialized = true;
    return this.backendMode;
  }

  getMode(): 'api' | 'sandbox' {
    return this.backendMode;
  }

  getHealth(): HealthStatus | null {
    return this.health;
  }

  setToken(token: string | null): void {
    apiClient.setToken(token);
  }

  async verifySession(): Promise<User | null> {
    await this.initConnection();
    if (this.backendMode === 'api') {
      try {
        const { user } = await apiClient.getMe();
        return user;
      } catch {
        return null;
      }
    }
    return null;
  }

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    await this.initConnection();
    if (this.backendMode === 'api') {
      return apiClient.login(email, password);
    }
    await delay(350);
    if (!email.trim() || !password) throw new Error('Email and password are required.');
    return {
      token: `pl_sandbox_${Date.now()}`,
      user: { ...currentUser, email: email.trim() },
    };
  }

  async demoLogin(): Promise<{ token: string; user: User }> {
    await this.initConnection();
    if (this.backendMode === 'api') {
      return apiClient.demoLogin();
    }
    await delay(250);
    return {
      token: `pl_sandbox_demo_${Date.now()}`,
      user: currentUser,
    };
  }

  async register(name: string, email: string, password: string): Promise<{ token: string; user: User }> {
    await this.initConnection();
    if (this.backendMode === 'api') {
      return apiClient.register(name, email, password);
    }
    await delay(400);
    if (!name.trim() || !email.trim() || password.length < 6) {
      throw new Error('Name, valid email, and password (6+ chars) are required.');
    }
    return {
      token: `pl_sandbox_${Date.now()}`,
      user: { ...currentUser, id: `usr_${Date.now()}`, name: name.trim(), email: email.trim(), role: 'analyst' },
    };
  }

  async getLabs(): Promise<Lab[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getLabs();
    await delay(150);
    return clone(this.state.labs);
  }

  async startLab(labId: string): Promise<Lab> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.startLab(labId);
    await delay(600);
    const lab = this.state.labs.find(l => l.id === labId);
    if (!lab) throw new Error(`Lab "${labId}" not found.`);
    lab.status = 'RUNNING';
    lab.cpuUsage = Math.round((Math.random() * 12 + 3) * 10) / 10;
    lab.memoryUsage = Math.round(Math.random() * 100 + 100);
    lab.uptime = '0m';
    this.saveSandboxState();
    return clone(lab);
  }

  async stopLab(labId: string): Promise<Lab> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.stopLab(labId);
    await delay(450);
    const lab = this.state.labs.find(l => l.id === labId);
    if (!lab) throw new Error(`Lab "${labId}" not found.`);
    lab.status = 'STOPPED';
    lab.cpuUsage = 0;
    lab.memoryUsage = 0;
    lab.uptime = '—';
    this.saveSandboxState();
    return clone(lab);
  }

  async resetLab(labId: string): Promise<Lab> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.resetLab(labId);
    await delay(750);
    const lab = this.state.labs.find(l => l.id === labId);
    if (!lab) throw new Error(`Lab "${labId}" not found.`);
    lab.status = 'RUNNING';
    lab.cpuUsage = 5;
    lab.memoryUsage = 150;
    lab.uptime = '0m';
    this.saveSandboxState();
    return clone(lab);
  }

  async getAttackScenarios(): Promise<AttackScenario[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getAttackScenarios();
    await delay(120);
    return clone(attackScenarios);
  }

  async executeAttack(
    scenarioId: string,
    onPhase?: (phase: number, name: string, output: string) => void
  ): Promise<{ result: AttackResult; newAlert: Alert | null }> {
    await this.initConnection();
    if (this.backendMode === 'api') {
      return apiClient.executeAttack(scenarioId, onPhase);
    }

    const scenario = attackScenarios.find(s => s.id === scenarioId);
    if (!scenario) throw new Error(`Attack scenario "${scenarioId}" not found.`);
    const lab = this.state.labs.find(l => l.id === scenario.targetLabId);
    if (!lab) throw new Error(`Target lab "${scenario.targetLabId}" not found.`);
    if (lab.status !== 'RUNNING') {
      throw new Error(`Target lab "${lab.name}" (${lab.containerName}) is ${lab.status.toLowerCase()}. Start the lab before executing this simulation.`);
    }

    for (const phase of scenario.attackPhases) {
      onPhase?.(phase.phase, phase.name, `$ ${phase.terminalCommand}\n\n${phase.terminalOutput}`);
      await delay(Math.min(phase.duration * 250, 750));
    }

    const newLog = buildScenarioLog(scenario, lab);
    this.state.logs.unshift(newLog);

    const matchedRules = findMatchingRules(this.state.rules, newLog, true);
    let newAlert: Alert | null = null;

    if (matchedRules.length > 0) {
      const primaryRule = matchedRules[0];
      matchedRules.forEach(r => {
        r.hitCount += 1;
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
      this.state.alerts.unshift(newAlert);
    }

    const tech = this.state.mitre.find(m => m.id === scenario.mitreTechniqueId);
    if (tech) {
      tech.attackCount += 1;
      tech.platformCoverage = true;
    }

    const result: AttackResult = {
      id: `res_${Date.now()}`,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      timestamp: newLog.timestamp,
      status: 'SUCCESS',
      durationSeconds: scenario.attackPhases.reduce((a, p) => a + p.duration, 0),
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
    this.state.history.unshift(result);
    this.saveSandboxState();

    return { result, newAlert };
  }

  async getLogs(labId?: string, level?: string, search?: string): Promise<LogEntry[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getLogs(labId, level, search);
    await delay(150);
    let r = [...this.state.logs];
    if (labId && labId !== 'ALL') r = r.filter(l => l.labId === labId);
    if (level && level !== 'ALL') r = r.filter(l => l.logLevel === level);
    if (search) {
      const q = search.toLowerCase();
      r = r.filter(
        l =>
          l.rawLine.toLowerCase().includes(q) ||
          l.requestPath.toLowerCase().includes(q) ||
          (l.iocAnnotation || '').toLowerCase().includes(q)
      );
    }
    return clone(r);
  }

  async getRules(): Promise<DetectionRule[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getRules();
    await delay(150);
    return clone(this.state.rules);
  }

  async toggleRule(ruleId: string): Promise<DetectionRule> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.toggleRule(ruleId);
    await delay(150);
    const rule = this.state.rules.find(r => r.id === ruleId);
    if (!rule) throw new Error('Detection rule not found.');
    rule.enabled = !rule.enabled;
    const tech = this.state.mitre.find(m => m.id === rule.mitreTechniqueId);
    if (tech) {
      tech.ruleCount = this.state.rules.filter(r => r.mitreTechniqueId === tech.id && r.enabled).length;
    }
    this.saveSandboxState();
    return clone(rule);
  }

  async testRule(ruleId: string): Promise<RuleTestResult> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.testRule(ruleId);
    await delay(150);
    const rule = this.state.rules.find(r => r.id === ruleId);
    if (!rule) throw new Error('Detection rule not found.');
    const matchedLogs = findMatchingLogs(rule, this.state.logs);
    return {
      ruleId: rule.id,
      matchedCount: matchedLogs.length,
      matchedLogs: clone(matchedLogs),
    };
  }

  async getAlerts(): Promise<Alert[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getAlerts();
    await delay(150);
    return clone(this.state.alerts);
  }

  async updateAlertStatus(alertId: string, status: AlertStatus): Promise<Alert> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.updateAlertStatus(alertId, status);
    await delay(150);
    const alert = this.state.alerts.find(a => a.id === alertId);
    if (!alert) throw new Error('Alert not found.');
    alert.status = status;
    this.saveSandboxState();
    return clone(alert);
  }

  async getMitreTechniques(): Promise<MitreTechnique[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getMitreTechniques();
    await delay(120);
    return clone(this.state.mitre);
  }

  async getAttackHistory(): Promise<AttackResult[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getAttackHistory();
    await delay(150);
    return clone(this.state.history);
  }

  async getReports(): Promise<Report[]> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.getReports();
    await delay(150);
    return clone(this.state.reports);
  }

  async generateReport(title: string, dateRange: string): Promise<Report> {
    await this.initConnection();
    if (this.backendMode === 'api') return apiClient.generateReport(title, dateRange);
    await delay(600);
    if (!title.trim()) throw new Error('Report title is required.');
    const detectedSimulations = this.state.history.filter(h => h.alertsTriggered > 0).length;
    const detectionRate =
      this.state.history.length > 0
        ? Math.min(100, Math.round((detectedSimulations / this.state.history.length) * 100))
        : 0;
    const r: Report = {
      id: `rep_${Date.now()}`,
      title: title.trim(),
      generatedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      dateRange: dateRange.trim() || 'Current Period',
      totalSimulations: this.state.history.length,
      successfulExploits: this.state.history.filter(h => h.status === 'SUCCESS').length,
      alertsGenerated: this.state.alerts.length,
      detectionRate,
      findings: [
        `${this.state.history.length} attack simulation(s) executed with ${this.state.alerts.length} detection alert(s) logged (${detectionRate}% simulation coverage).`,
        `${this.state.rules.filter(rule => rule.enabled).length} of ${this.state.rules.length} Sigma detection rules are currently enabled.`,
      ],
      recommendations: [
        'Ensure all Sigma detection rules are enabled before running regression exercises.',
        'Review unresolved CRITICAL and HIGH alerts in the Detection Engine triage queue.',
      ],
      summary: `Assessment covering ${this.state.history.length} attack simulation(s) across ${this.state.labs.length} lab environments.`,
    };
    this.state.reports.unshift(r);
    this.saveSandboxState();
    return clone(r);
  }

  async resetDemo(): Promise<void> {
    await this.initConnection();
    if (this.backendMode === 'api') {
      await apiClient.resetDemo();
      return;
    }
    this.state = this.defaultState();
    localStorage.removeItem(STORAGE_KEY);
    this.saveSandboxState();
  }
}

export const mockApi = new HybridPurpleLabService();
