// ─── Enums ───────────────────────────────────────────────

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
export type LabStatus = 'RUNNING' | 'STOPPED' | 'STARTING' | 'ERROR' | 'RESTARTING';
export type AttackStatus = 'IDLE' | 'EXECUTING' | 'SUCCESS' | 'FAILED' | 'ANALYZING';

// ─── User ────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'analyst' | 'admin';
}

// ─── Lab Environment ─────────────────────────────────────

export interface ExposedService {
  port: number;
  service: string;
  version: string;
}

export interface Lab {
  id: string;
  name: string;
  description: string;
  containerName: string;
  imageName: string;
  imageTag: string;
  port: number;
  status: LabStatus;
  cpuUsage: number;
  memoryUsage: number;
  memoryLimit: number;
  vulnerabilitiesCount: number;
  uptime: string;
  targetUrl: string;
  architecture: string;        // e.g. "Node.js 18 + Express 4.18 + SQLite 3"
  osPlatform: string;          // e.g. "Debian 11 (Bullseye)"
  dockerCommand: string;       // the actual docker run command
  networkSubnet: string;       // e.g. "172.18.0.0/16"
  containerIp: string;         // e.g. "172.18.0.2"
  exposedServices: ExposedService[];
}

// ─── Attack Phases & Scenarios ───────────────────────────

export interface AttackPhase {
  phase: number;
  name: string;
  description: string;
  terminalCommand: string;
  terminalOutput: string;
  duration: number;
}

export interface AttackScenario {
  id: string;
  title: string;
  shortDescription: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  targetLabId: string;
  mitreTactic: string;
  mitreTechniqueId: string;
  mitreTechniqueName: string;
  estimatedDuration: string;

  // Educational content
  learningObjectives: string[];
  prerequisites: string[];
  howItWorks: string;
  defensiveCountermeasures: string[];
  cveReferences: string[];
  toolsUsed: string[];
  attackPhases: AttackPhase[];
}

// ─── Logs ────────────────────────────────────────────────

export interface LogEntry {
  id: string;
  timestamp: string;
  labId: string;
  sourceIp: string;
  rawLine: string;               // Real Apache/Nginx log format
  requestMethod: string;
  requestPath: string;
  statusCode: number;
  responseSize: number;
  userAgent: string;
  logLevel: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  isMalicious: boolean;
  iocAnnotation?: string;        // "Why is this suspicious?" explanation
}

// ─── Detection Rules (Sigma-style) ──────────────────────

export interface DetectionRule {
  id: string;
  title: string;
  status: 'stable' | 'test' | 'experimental';
  category: string;
  severity: Severity;
  author: string;
  date: string;
  description: string;
  mitreTechniqueId: string;
  logsource: string;
  sigmaYaml: string;              // The full Sigma YAML rule
  enabled: boolean;
  hitCount: number;
  falsepositives: string[];
}

// ─── Alerts ──────────────────────────────────────────────

export interface Alert {
  id: string;
  timestamp: string;
  ruleId: string;
  ruleTitle: string;
  severity: Severity;
  labId: string;
  labName: string;
  sourceIp: string;
  targetPath: string;
  mitreTactic: string;
  mitreTechniqueId: string;
  mitreTechniqueName: string;
  matchedLogLine: string;
  scenarioId?: string;
  status: 'new' | 'investigating' | 'resolved' | 'false_positive';
}

export type AlertStatus = Alert['status'];

export interface RuleTestResult {
  ruleId: string;
  matchedCount: number;
  matchedLogs: LogEntry[];
}

// ─── Attack Results ──────────────────────────────────────

export interface AttackResult {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  timestamp: string;
  status: 'SUCCESS' | 'FAILED' | 'BLOCKED';
  durationSeconds: number;
  logsGenerated: number;
  alertsTriggered: number;
  mitreTechniqueId: string;
  mitreTechniqueName: string;
  labName: string;
  terminalOutput: string;
  lessonsLearned: string;
}

// ─── MITRE ATT&CK ───────────────────────────────────────

export interface MitreTechnique {
  id: string;
  name: string;
  tactic: string;
  description: string;
  detectionGuidance: string;
  platformCoverage: boolean;
  attackCount: number;
  ruleCount: number;
  url: string;
}

// ─── Reports ─────────────────────────────────────────────

export interface Report {
  id: string;
  title: string;
  generatedAt: string;
  dateRange: string;
  totalSimulations: number;
  successfulExploits: number;
  alertsGenerated: number;
  detectionRate: number;
  findings: string[];
  recommendations: string[];
  summary: string;
}
