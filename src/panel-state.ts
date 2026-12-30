import type { ActivationReceipt } from './activation.ts'
import type { Conversation } from './conversation.ts'
import type { Pursuit } from './pursuit.ts'
import type { Continuity } from './continuity.ts'
import type { Intent, Revisit, Opportunity, Decision } from './autonomy.ts'
import type { PersonalService } from './service.ts'

export type PermissionMode = 'full' | 'ask'
type SessionView = { id: string; createdAt?:string; title: string; status?: string; model?: string; effort?: string; reason?: string }
type IntentionView = Partial<Pick<Intent, 'eventIds' | 'source' | 'updatedBy' | 'revision'>> & { id: string; title: string; reason: string; state: string; sessionId?: string; question?: string; updatedAt?: string }
type ActivityView = { id: string; at: string; kind: string; summary: string; reason?: string; sessionId?: string }
export type ChangeView = { origin?:{ sessionId:string; startSeq:number; throughSeq:number }; id: string; at: string; updatedAt?: string; parentId?: string; history?: { at:string; event:string }[]; summary: string; reason?: string; status?: string; sessionId?: string;
  activation?: { target: string; required: 'plugin-reload' | 'host-restart'; status: 'pending' }[] }
export type ReceiptView = Pick<ActivationReceipt, 'id' | 'changeId' | 'status' | 'requestedAt' | 'updatedAt' | 'loadedAt' | 'error' | 'runtime'>
type Snapshot = ReturnType<PersonalService['snapshot']>
export type State = Pick<Snapshot, 'tasks' | 'memories' | 'health' | 'busy'> & {
  mainId: string
  reading?:string
  motionVersion?: string
  largeHistory?:boolean
  methods?:{ memoryId:string; intent?:{ id:string; revision:number }; changeId?:string }[]
  opportunities?: Opportunity[]
  revisits?: Revisit[]
  decisions?: Decision[]
  orientation?: ReturnType<Continuity['current']>
  reflections?: Snapshot['reflections']
  working?: { startSeq?: number; ownerMessageId?: string; question?: string; tool?: string; status?: string; seq?: number }
  pursuit?: ReturnType<Pursuit['view']>
  deliveries?: (ReturnType<Conversation['recentDeliveries']>[number] & { startSeq?: number })[]
  runtime?: { version: string; targetDsh?: string; runtimeHash: string }
  permissions?: { mode: PermissionMode; status: 'applied' | 'pending' | 'error'; detail?: string; scope?: string; nativePreset?: string; revision?: number }
  viewVersion?: string
  autonomy?: { state: 'running' | 'paused' | 'stopped'; reason?: string; recoverable?: boolean }
  sessions?: SessionView[]
  intentions?: IntentionView[]
  activity?: ActivityView[]
  changes?: ChangeView[]
  activation?: { supervisor?: unknown; receipts: ReceiptView[] }
}

// Ephemeral UI addresses only. Never put records, drafts, capabilities,
// credentials, pending mutations or voice/video state in this object.
export type Original = { kind:'memory' | 'task' | 'session' | 'change'; id:string }
export type PanelLocation = {
  activity?:{ selected?:string; origin?:string; trail?:Original[]; whole:boolean; sheet?:'source'|'all'; expanded?:boolean; scope?:string; index?:{matches?:string[]}
    pose?:Pick<import('./spatial-camera.ts').View,'target'|'distance'|'pitch'|'yaw'> }
}
