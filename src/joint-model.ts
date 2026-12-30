import type { ActivityMap, Edge, Kind, Point } from './activity-map.ts'

export type JointDomain = 'session' | 'activity' | 'intent' | 'memory' | 'change'
export type JointState = 'normal' | 'replaced' | 'invalid' | 'restricted' | 'closed' | 'open' | 'revised'
export type JointNode = { point: Point; domain: JointDomain; state: JointState }
export type JointModel = { nodes: JointNode[]; edges: Edge[] }

// The item's own archive determines its domain. An execution observed in a
// conversation and later cited in a memory is still a single execution.
const domains: Record<Kind, JointDomain> = {
  session: 'session', exchange: 'session', live: 'session',
  log: 'activity', tool: 'activity', file: 'activity', material: 'activity', run: 'activity',
  event: 'activity', opportunity: 'activity', revisit: 'activity', decision: 'activity',
  goal: 'intent', step: 'intent', task: 'intent', intent: 'intent', evidence: 'intent',
  frame: 'intent', claim: 'intent', check: 'intent', result: 'intent',
  memory: 'memory', reflection: 'memory', orientation: 'memory',
  change: 'change', receipt: 'change',
}

function stateOf(p: Point, map: ActivityMap): JointState {
  const status = p.status
  if (p.kind === 'memory') {
    // These facts come from the host projection. A counterexample can
    // restrict a judgment without invalidating every other observation.
    if (status === 'superseded') return 'replaced'
    if (status === '依据失效') return 'invalid'
    if (status === '适用范围受限') return 'restricted'
    if (status === 'proposed') return 'open'
    if (status === 'rejected') return 'closed'
    if (p.corrected && status === 'accepted') return 'revised'
  }
  if (p.kind === 'claim' && map.outputs.get(p.key)?.some(e =>
    !e.context && e.effect === 'counter' && (map.byKey.get(e.to)?.kind === 'check' || map.byKey.get(e.to)?.kind === 'frame')
  )) return 'invalid'
  if (p.kind === 'intent' || p.kind === 'task' || p.kind === 'goal') {
    if (status === 'done' || status === 'completed' || status === 'merged' || status === 'closed' ||
      status === 'stopped' || status === 'cancelled' || status === 'dropped') return 'closed'
    // A previous version can retain its original waiting status. Never
    // offer that historical request as a second current decision.
    if (p.kind === 'intent' && map.outputs.get(p.key)?.some(e =>
      !e.context && e.effect === 'revision' && map.byKey.get(e.to)?.kind === 'intent'
    )) return 'normal'
    if (status === 'open' || status === 'waiting' || status === 'choice' || status === '等待决定') return 'open'
  }
  if (p.kind === 'opportunity' && status === 'awaiting_decision') return 'open'
  if (p.kind === 'opportunity' && status === 'settled') return 'closed'
  return 'normal'
}

// activityMap addresses an intention by revision/id. If an intermediate
// page is absent there is no edge through that gap, but an explicitly newer
// revision is still sufficient to retire the earlier request.
function checkVersions(nodes: JointNode[]) {
  const latest = new Map<string, { revision: number; node: JointNode }>()
  for (const node of nodes) {
    if (node.point.kind !== 'intent') continue
    const parts = /^([1-9]\d*)\/(.+)$/s.exec(node.point.id)
    if (!parts) continue
    const revision = Number(parts[1]), id = parts[2]!
    if (!Number.isSafeInteger(revision)) continue
    const previous = latest.get(id)
    if (!previous || previous.revision < revision) {
      if (previous?.node.state === 'open') previous.node.state = 'normal'
      latest.set(id, { revision, node })
    } else if (previous.revision > revision && node.state === 'open') node.state = 'normal'
  }
}

/** Project the complete resolved index. Use point.key for picking and for
 * opening the original. Keep membership, revision, evidence and withdrawal
 * distinct on the edge itself, even where they share a destination. */
export function buildModel(map: ActivityMap): JointModel {
  const nodes = map.points.map(point => ({ point, domain: domains[point.kind], state: stateOf(point, map) }))
  checkVersions(nodes)
  const edges: Edge[] = []
  for (const inputs of map.inputs.values()) for (const e of inputs) {
    if (e.from !== e.to && map.byKey.has(e.from) && map.byKey.has(e.to)) edges.push(e)
  }
  return { nodes, edges }
}
