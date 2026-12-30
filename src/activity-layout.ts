import type { ActivityMap, Edge, Point } from './activity-map.ts'

const prior:Record<string,string> = {
  '记录于此回合':'来源对话', '会话摘录':'来源会话','事项成果':'所属事项','事项材料':'所属事项',
  '修订':'原记录', '拟修订':'原记录', '改写判断':'原判断', '理解修订':'此前理解', '意图修订':'先前意图',
  '承接候选':'此前候选', '依此实践':'采用方法', '实践产出':'实践', '加载回执':'自身改动', '上级事项':'上级事项',
  '执行回执':'所属目标', '复核引用':'所属目标', '当前工具':'所属目标', '计划':'所属目标', '启动通知':'加载回执', '触发思考':'观察', '检验对象':'原判断',
}
export const relation = (e:Edge, input:boolean) => input ? prior[e.why] || e.why : e.why==='关联会话'?'活动记录':e.why==='来源会话'?'会话记录':e.why==='执行会话'?'执行事项':e.why === '记录于此回合' ? '本回合记录' : e.why==='依据意图'?'落实意图':e.why === '依据' ? '据此形成' :
  e.why === '原有依据' ? '曾以此为据' : e.why === '来源事项' ? '事项记录' : e.why === '上级事项' ? '下级事项' : e.why

// Describe only what the two indexes establish. A valid co-premise is not
// itself withdrawn when the judgment it supported loses a different premise.
export function localReading(map:ActivityMap,p:Point) {
  const before=map.inputs.get(p.key)??[], after=map.outputs.get(p.key)??[]
  const inputs=before.filter(e=>!e.context),uses=after.filter(e=>!e.context)
  const cut=inputs.filter(e=>e.effect==='withdrawn')
  const broken=uses.filter(e=>e.effect==='withdrawn')
  const former=inputs.find(e=>e.effect==='revision')
  const next=uses.find(e=>e.effect==='revision')
  const basis=inputs.filter(e=>e.why==='依据')
  const links=uses.filter(e=>e.why==='依据')
  if(uses.some(e=>e.effect==='counter')) {
    if(uses.some(e=>e.why==='观察材料')) return {note:'同一份材料既被引用，又构成反例'}
    return {note:'这条记录在检验中成为反例或被否定'}
  }
  if(p.kind==='decision' && inputs.some(e=>e.why==='审视意图') && uses.some(e=>e.why==='据决定更新'))
    return {note:'复查原有意图后作出决定，意图随之更新'}
  if(p.kind==='event' && inputs.some(e=>e.why==='事项反馈') && uses.some(e=>e.why==='触发思考'))
    return {note:'事项回执触发了新的思考机会'}
  if(p.kind==='run' && inputs.some(e=>e.why==='依此实践') && uses.some(e=>e.why==='实践产出'))
    return {note:'按既有做法执行，留下实测材料'}
  if(cut.length) return {
    note:cut.length+' 项依据失效'+(basis.length?'，另有 '+basis.length+' 项依据保留':''),
    detail:broken.length?broken.length+' 项后续失去依据':'失效前的原件仍可查阅',
  }
  if(broken.length) return {
    note:(next?'已修订，':'')+broken.length+' 项直接引用失去依据',
    detail:next?'修订和原有引用可分别查看':'查看原件可核对失效原因',
  }
  if(p.status==='适用范围受限') return {
    note:inputs.some(e=>e.effect==='counter')?'检验出现反例，适用范围受限':'适用范围受限，原件仍可追溯',
  }
  if(inputs.some(e=>e.effect==='conflict')) return {note:'检验有分歧，需核对原件'}
  if(inputs.some(e=>e.effect==='counter')) return {note:'有反例或被否定的判断，点开可核对'}
  if(inputs.some(e=>e.effect==='pending')) return {note:'拟议中的修订，尚未代替原记录'}
  if(inputs.some(e=>e.effect==='rejected')) return {note:'修订未接纳，保留提案记录'}
  if(former && p.corrected) {
    const lost=(map.outputs.get(former.from)??[]).filter(e=>e.effect==='withdrawn').length
    return {note:lost?'本人已纠正，原记录有 '+lost+' 项直接引用失效':'本人已纠正，可回看原记录'}
  }
  if(basis.length>1) return {note:basis.length+' 项依据在此汇合'+(links.length?'，'+links.length+' 项后续引用':'')}
  if(links.length>1) return {note:links.length+' 项后续共同引用这条记录'}
  if(former) return {note:former.why+'，可沿原记录回看'}
  if(next) return {note:'已有修订，可从依据查看新记录'}
  if(inputs.length && uses.length) return {note:'有 '+inputs.length+' 项来由，也有 '+uses.length+' 项后续'}
  if(inputs.length || uses.length) {
    const e=(inputs[0]??uses[0])!
    return {note:relation(e,!!inputs.length)+' · 可查原件'}
  }
  if(p.missing) return {note:'有引用尚未核实，暂不连接'}
  return {note:before.length || after.length?'只有归属记录，尚无承接依据':'独立记录，按时间定位'}
}
