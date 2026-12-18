import { describe, expect, it } from 'vitest'
import { DocumentFormatEnum } from '@blacksmith/api'
import { ARTIFACT_TYPE_APPS } from '../manifests'

const types = ARTIFACT_TYPE_APPS.map((app) => app.adds.artifactType)

describe('artifact type apps', () => {
  it('should give every app its own id', () => {
    const ids = ARTIFACT_TYPE_APPS.map((app) => app.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('should name each app as the backend does: studio and its format', () => {
    for (const app of ARTIFACT_TYPE_APPS) {
      expect(app.id).toBe(`studio.${app.adds.artifactType.key.replace('_', '-')}`)
    }
  })

  it('should give every stored format but an uploaded file one app', () => {
    const written = Object.values(DocumentFormatEnum).filter((format) => format !== DocumentFormatEnum.FILE)
    expect(types.map((type) => type.key).sort()).toEqual([...written].sort())
  })
})
