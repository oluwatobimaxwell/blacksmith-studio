import { Handle } from '@xyflow/react'
import { STAGE_HANDLE_SPECS } from '../../utils'

/** Every side a stage's edges leave or arrive on: along the path, and under it for the ways back. */
export function StageHandles() {
  return (
    <>
      {STAGE_HANDLE_SPECS.map((handle) => (
        <Handle key={handle.id} {...handle} isConnectable={false} />
      ))}
    </>
  )
}
