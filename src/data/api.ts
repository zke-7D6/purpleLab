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

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export interface HealthStatus {
  status: string;
  mode: string;
  dockerAvailable?: boolean;
}

class ApiClient {
  private token: string | null = null;
  private cachedScenarios: AttackScenario[] | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  async checkHealth(): Promise<HealthStatus | null> {
    try {
      const res = await fetch(`${API_BASE}/api/health`, {
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return null;
      const data = (await res.json()) as HealthStatus;
      if (data?.status === 'ok' && data?.mode === 'backend') {
        return data;
      }
      return null;
    } catch {
      return null;
    }
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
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

  async demoLogin(): Promise<{ token: string; user: User }> {
    const result = await this.request<{ token: string; user: User }>('/api/auth/demo', {
      method: 'POST',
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

  async getMe(): Promise<{ user: User }> {
    return this.request('/api/auth/me');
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
    const list = await this.request<AttackScenario[]>('/api/scenarios');
    this.cachedScenarios = list;
    return list;
  }

  async executeAttack(
    scenarioId: string,
    onPhase?: (phase: number, name: string, output: string) => void
  ): Promise<{ result: AttackResult; newAlert: Alert | null }> {
    const scenarios = this.cachedScenarios || (await this.getAttackScenarios());
    const scenario = scenarios.find(s => s.id === scenarioId);

    // Execute against real backend first so lab state validation & persistence happen immediately
    const response = await this.request<{ result: AttackResult; newAlert: Alert | null }>('/api/attacks/execute', {
      method: 'POST',
      body: JSON.stringify({ scenarioId }),
    });

    if (scenario && onPhase) {
      for (const phase of scenario.attackPhases) {
        onPhase(phase.phase, phase.name, `$ ${phase.terminalCommand}\n\n${phase.terminalOutput}`);
        await new Promise(r => setTimeout(r, Math.min(phase.duration * 250, 750)));
      }
    }

    return response;
  }

  async getLogs(labId?: string, level?: string, search?: string): Promise<LogEntry[]> {
    const params = new URLSearchParams();
    if (labId && labId !== 'ALL') params.set('lab_id', labId);
    if (level && level !== 'ALL') params.set('level', level);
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

  async testRule(ruleId: string): Promise<RuleTestResult> {
    return this.request(`/api/rules/${ruleId}/test`, { method: 'POST' });
  }

  async getAlerts(): Promise<Alert[]> {
    return this.request('/api/alerts');
  }

  async updateAlertStatus(alertId: string, status: AlertStatus): Promise<Alert> {
    return this.request(`/api/alerts/${alertId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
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

  async resetDemo(): Promise<void> {
    await this.request('/api/demo/reset', { method: 'POST' });
  }
}

export const apiClient = new ApiClient();
