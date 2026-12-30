import { prepare, unpack } from './history-space.ts'
import { weave } from './history-weave.ts'

// The main thread needs the addresses to navigate, but it need not
// tessellate several thousand records between two pointer events.
self.onmessage=({data})=>{
  const scene=prepare(data,false)
  const mesh=weave(unpack(scene))
  self.postMessage({...scene,mesh},{transfer:[mesh.vertices.buffer,mesh.indices.buffer,mesh.runs.buffer,mesh.boxes.buffer]})
}
