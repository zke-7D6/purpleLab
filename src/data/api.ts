// Drop-in replacement for src/data/mockApi.ts.
// Same class shape, same method signatures -- so existing pages/components
// that call `mockApi.xxx()` keep working if you swap the import.
//
// Usage: replace `import { mockApi } from './data/mockApi'` with
// `import { mockApi } from './data/api'` (after copying this file to
// src/data/api.ts), or just overwrite mockApi.ts's contents with this file
// once you're ready to fully cut over.

import type {
  Lab, AttackScenario, LogEntry, DetectionRule,
  Alert, AttackResult, Report, User, MitreTechnique
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class ApiService {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

    const res = await fetch(`${API_URL}${path}`, { ...options, headers });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(body.detail || `Request failed: ${res.status}`);
    }
    return res.json();
  }

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const result = await this.request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(result.token);
    return result;
  }

  async register(name: string, email: string, password: string): Promise<{ token: string; user: User }> {
    const result = await this.request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    this.setToken(result.token);
    return result;
  }

  async getLabs(): Promise<Lab[]> {
    return this.request('/api/labs');
  }

  async startLab(labId: string): Promise<Lab> {
    return this.request(`/api/labs/${labId}/start`, { method: 'POST' });
  }

  async stopLab(labId: string): Promise<Lab> {
    return this.request(`/api/labs/${labId}/stop`, { method: 'POST' });
  }

  async resetLab(labId: string): Promise<Lab> {
    return this.request(`/api/labs/${labId}/reset`, { method: 'POST' });
  }

  async getAttackScenarios(): Promise<AttackScenario[]> {
    return this.request('/api/scenarios');
  }

  // NOTE: unlike the mock, this does not stream per-phase callbacks yet --
  // the backend runs the attack and returns the final result. If you want
  // the phase-by-phase terminal animation to keep working, animate through
  // `scenario.attackPhases` client-side (you already have that data from
  // getAttackScenarios()) while this request is in flight, e.g.:
  //
  //   const scenario = scenarios.find(s => s.id === scenarioId)!;
  //   for (const phase of scenario.attackPhases) {
  //     onPhase?.(phase.phase, phase.name, phase.terminalOutput);
  //     await sleep(phase.duration * 400);
  //   }
  //   const real = await api.executeAttack(scenarioId); // no onPhase arg needed here
  //
  async executeAttack(
    scenarioId: string,
    _onPhase?: (phase: number, name: string, output: string) => void
  ): Promise<{ result: AttackResult; newAlert: Alert }> {
    return this.request('/api/attacks/execute', {
      method: 'POST',
      body: JSON.stringify({ scenarioId }),
    });
  }

  async getLogs(labId?: string, level?: string, search?: string): Promise<LogEntry[]> {
    const params = new URLSearchParams();
    if (labId) params.set('lab_id', labId);
    if (level) params.set('level', level);
    if (search) params.set('search', search);
    const qs = params.toString();
    return this.request(`/api/logs${qs ? `?${qs}` : ''}`);
  }

  async getRules(): Promise<DetectionRule[]> {
    return this.request('/api/rules');
  }

  async toggleRule(ruleId: string): Promise<DetectionRule> {
    return this.request(`/api/rules/${ruleId}/toggle`, { method: 'POST' });
  }

  async getAlerts(): Promise<Alert[]> {
    return this.request('/api/alerts');
  }

  async getMitreTechniques(): Promise<MitreTechnique[]> {
    return this.request('/api/mitre');
  }

  async getAttackHistory(): Promise<AttackResult[]> {
    return this.request('/api/history');
  }

  async getReports(): Promise<Report[]> {
    return this.request('/api/reports');
  }

  async generateReport(title: string, dateRange: string): Promise<Report> {
    return this.request('/api/reports', {
      method: 'POST',
      body: JSON.stringify({ title, dateRange }),
    });
  }
}

export const mockApi = new ApiService();

// AuthContext.tsx reads/writes localStorage directly and never calls a
// "restore token" method, so on app load you'll also want one line in
// AuthContext's useEffect (where it reads `savedToken` from localStorage):
//
//   mockApi.setToken(savedToken);
//
// right after `setToken(savedToken)`, so the client sends it on
// subsequent requests.
