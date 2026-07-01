export type Page =
  | 'home'
  | 'companions'
  | 'chat'
  | 'sync'
  | 'workspace';

export type WorkspaceTab = 'roles' | 'interaction' | 'conversation' | 'story' | 'memory' | 'world';

export interface Theme {
  id: string;
  name: string;
  description: string;
}

export interface ReplyRule {
  id: string;
  name: string;
  trigger: string;
  guidance: string;
  priority: number;
}

export interface ReplyTemplate {
  id: string;
  title: string;
  body: string;
  tags: string[];
}

export interface PokeInteraction {
  id: string;
  gesture: string;
  response: string;
  affinityDelta: number;
}

export interface CompanionEvent {
  id: string;
  title: string;
  condition: string;
  result: string;
}

export interface AffinityLevel {
  id: string;
  name: string;
  min: number;
  max: number;
  notes: string;
}

export interface Memory {
  id: string;
  title: string;
  content: string;
  category?: '喜好' | '讨厌' | '重要日期' | '称呼' | '其他';
  importance: number;
  updatedAt: string;
}

export interface StoryChapter {
  id: string;
  title: string;
  content: string;
  trigger?: string;
  notes?: string;
  updatedAt: string;
}

export interface WorldSetting {
  name: string;
  background: string;
  locations: string;
  rules: string;
  era: string;
  notes: string;
  updatedAt: string;
}

export interface Character {
  id: string;
  name: string;
  avatarUrl: string;
  description: string;
  personality: string;
  updatedAt: string;
}

export interface CompanionSystem {
  id: string;
  name: string;
  description: string;
  characters: Character[];
  themes: Theme[];
  replyRules: ReplyRule[];
  replyLibrary: ReplyTemplate[];
  pokeInteractions: PokeInteraction[];
  events: CompanionEvent[];
  affinityLevels: AffinityLevel[];
  memories: Memory[];
  stories?: StoryChapter[];
  worldSetting?: WorldSetting;
  createdAt: string;
  updatedAt: string;
}

export interface SyncSettings {
  serverUrl: string;
  token: string;
}

export interface ChatMessage {
  id: string;
  systemId: string;
  characterId: string;
  role: 'user' | 'companion';
  content: string;
  createdAt: string;
}

export interface CompanionRuntime {
  id: string;
  systemId: string;
  characterId: string;
  affinity: number;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface AppBackup {
  version: 1;
  exportedAt: string;
  systems: CompanionSystem[];
  settings: SyncSettings;
  runtimes?: CompanionRuntime[];
}

export interface ConflictReport {
  keptLocal: string[];
  acceptedRemote: string[];
}
