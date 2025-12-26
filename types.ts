
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: any;
}

export enum ToolType {
  TERMINAL = 'TERMINAL',
  OSINT = 'OSINT',
  FORENSICS = 'FORENSICS',
  NETWORK = 'NETWORK',
  DARKWEB = 'DARKWEB',
  BIOMETRICS = 'BIOMETRICS'
}

export interface TerminalEntry {
  command: string;
  output: string;
  type: 'cmd' | 'info' | 'error' | 'success';
}

export interface Evidence {
  id: string;
  title: string;
  source: string;
  description: string;
  type: 'image' | 'text' | 'log' | 'hash';
  data: string;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface TrafficPacket {
  id: string;
  timestamp: string;
  source: string;
  destination: string;
  type: 'SYN' | 'ACK' | 'DNS' | 'HTTP' | 'TLS' | 'UDP';
  size: string;
  status: 'allowed' | 'blocked' | 'suspicious';
}
