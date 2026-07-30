import type {
  Lab, AttackScenario, LogEntry, DetectionRule,
  Alert, AttackResult, Report, User, MitreTechnique
} from '../types';
import {
  initialLabs, attackScenarios, initialLogs, initialRules,
  initialAlerts, attackHistory, mitreTechniquesList, mockReports, currentUser
} from './mockData';

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

class MockApiService {
  private labs: Lab[] = [...initialLabs];
  private logs: LogEntry[] = [...initialLogs];
  private rules: DetectionRule[] = [...initialRules];
  private alerts: Alert[] = [...initialAlerts];
  private history: AttackResult[] = [...attackHistory];
  private reports: Report[] = [...mockReports];

  async login(email: string): Promise<{ token: string; user: User }> {
    await delay(400);
    return { token: 'pl_session_' + Date.now(), user: { ...currentUser, email } };
  }

  async register(name: string, email: string): Promise<{ token: string; user: User }> {
    await delay(500);
    return { token: 'pl_session_' + Date.now(), user: { ...currentUser, name, email } };
  }

  async getLabs(): Promise<Lab[]> { await delay(200); return [...this.labs]; }

  async startLab(labId: string): Promise<Lab> {
    await delay(800);
    this.labs = this.labs.map(l => l.id === labId ? { ...l, status: 'RUNNING', cpuUsage: Math.random() * 12 + 3, memoryUsage: Math.random() * 100 + 100, uptime: '0m' } : l);
    return this.labs.find(l => l.id === labId)!;
  }

  async stopLab(labId: string): Promise<Lab> {
    await delay(600);
    this.labs = this.labs.map(l => l.id === labId ? { ...l, status: 'STOPPED', cpuUsage: 0, memoryUsage: 0, uptime: '—' } : l);
    return this.labs.find(l => l.id === labId)!;
  }

  async resetLab(labId: string): Promise<Lab> {
    await delay(1000);
    this.labs = this.labs.map(l => l.id === labId ? { ...l, status: 'RUNNING', cpuUsage: 5, memoryUsage: 150, uptime: '0m' } : l);
    return this.labs.find(l => l.id === labId)!;
  }

  async getAttackScenarios(): Promise<AttackScenario[]> { await delay(150); return attackScenarios; }

  async executeAttack(
    scenarioId: string,
    onPhase?: (phase: number, name: string, output: string) => void
  ): Promise<{ result: AttackResult; newAlert: Alert }> {
    const scenario = attackScenarios.find(s => s.id === scenarioId) || attackScenarios[0];
    const lab = this.labs.find(l => l.id === scenario.targetLabId) || this.labs[0];

    for (const phase of scenario.attackPhases) {
      onPhase?.(phase.phase, phase.name, phase.terminalOutput);
      await delay(phase.duration * 400);
    }

    const ts = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const newLog: LogEntry = {
      id: `log_${Date.now()}`,
      timestamp: ts,
      labId: lab.id,
      sourceIp: '172.18.0.1',
      rawLine: `172.18.0.1 - - [${new Date().toUTCString()}] "POST ${scenario.attackPhases[1]?.terminalCommand?.substring(0, 40) || '/exploit'} HTTP/1.1" 200 832`,
      requestMethod: 'POST',
      requestPath: scenario.attackPhases[1]?.terminalCommand?.match(/http:\/\/[^\s]+/)?.[0] || '/exploit',
      statusCode: 200,
      responseSize: 832,
      userAgent: 'PurpleLab/1.0',
      logLevel: 'ERROR',
      isMalicious: true,
      iocAnnotation: `Simulated ${scenario.title} attack executed by PurpleLab engine`,
    };
    this.logs.unshift(newLog);

    const newAlert: Alert = {
      id: `alt_${Date.now()}`,
      timestamp: ts,
      ruleId: this.rules.find(r => r.mitreTechniqueId === scenario.mitreTechniqueId)?.id || 'unknown',
      ruleTitle: this.rules.find(r => r.mitreTechniqueId === scenario.mitreTechniqueId)?.title || scenario.title,
      severity: scenario.difficulty === 'Advanced' ? 'CRITICAL' : 'HIGH',
      labId: lab.id,
      labName: lab.name,
      sourceIp: '172.18.0.1',
      targetPath: newLog.requestPath,
      mitreTactic: scenario.mitreTactic,
      mitreTechniqueId: scenario.mitreTechniqueId,
      mitreTechniqueName: scenario.mitreTechniqueName,
      matchedLogLine: newLog.rawLine,
      status: 'new',
    };
    this.alerts.unshift(newAlert);

    const result: AttackResult = {
      id: `res_${Date.now()}`,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      timestamp: ts,
      status: 'SUCCESS',
      durationSeconds: scenario.attackPhases.reduce((a, p) => a + p.duration, 0),
      logsGenerated: Math.floor(Math.random() * 10) + 5,
      alertsTriggered: 1,
      mitreTechniqueId: scenario.mitreTechniqueId,
      mitreTechniqueName: scenario.mitreTechniqueName,
      labName: lab.name,
      terminalOutput: scenario.attackPhases[scenario.attackPhases.length - 1].terminalOutput,
      lessonsLearned: `Review the defensive countermeasures section for ${scenario.title} to understand how to prevent this attack.`,
    };
    this.history.unshift(result);

    return { result, newAlert };
  }

  async getLogs(labId?: string, level?: string, search?: string): Promise<LogEntry[]> {
    await delay(200);
    let r = [...this.logs];
    if (labId && labId !== 'ALL') r = r.filter(l => l.labId === labId);
    if (level && level !== 'ALL') r = r.filter(l => l.logLevel === level);
    if (search) { const q = search.toLowerCase(); r = r.filter(l => l.rawLine.toLowerCase().includes(q) || l.requestPath.toLowerCase().includes(q) || (l.iocAnnotation || '').toLowerCase().includes(q)); }
    return r;
  }

  async getRules(): Promise<DetectionRule[]> { await delay(200); return [...this.rules]; }

  async toggleRule(ruleId: string): Promise<DetectionRule> {
    await delay(200);
    this.rules = this.rules.map(r => r.id === ruleId ? { ...r, enabled: !r.enabled } : r);
    return this.rules.find(r => r.id === ruleId)!;
  }

  async getAlerts(): Promise<Alert[]> { await delay(200); return [...this.alerts]; }

  async getMitreTechniques(): Promise<MitreTechnique[]> { await delay(150); return mitreTechniquesList; }

  async getAttackHistory(): Promise<AttackResult[]> { await delay(200); return [...this.history]; }

  async getReports(): Promise<Report[]> { await delay(200); return [...this.reports]; }

  async generateReport(title: string, dateRange: string): Promise<Report> {
    await delay(800);
    const r: Report = {
      id: `rep_${Date.now()}`, title, generatedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      dateRange, totalSimulations: this.history.length, successfulExploits: this.history.filter(h => h.status === 'SUCCESS').length,
      alertsGenerated: this.alerts.length, detectionRate: Math.min(100, Math.round(this.alerts.length / Math.max(1, this.history.length) * 100)),
      findings: [`${this.history.length} simulations executed with ${this.alerts.length} detection alerts generated.`],
      recommendations: ['Review unfixed vulnerability categories and apply recommended countermeasures.'],
      summary: `Assessment covering ${this.history.length} attack simulations across lab environments.`,
    };
    this.reports.unshift(r);
    return r;
  }
}

export const mockApi = new MockApiService();
