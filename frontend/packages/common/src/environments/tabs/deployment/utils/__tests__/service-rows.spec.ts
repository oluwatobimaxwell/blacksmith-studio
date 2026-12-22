import { describe, expect, it } from 'vitest'
import type { RuntimeContainer } from '@blacksmith/api'
import type { ServiceNetwork } from '../service-network'
import { serviceRows } from '../service-rows'

describe('serviceRows', () => {
  it('should keep the order given and leave out a service whose network is not known yet', () => {
    const web = { name: 'web' } as RuntimeContainer
    const api = { name: 'api' } as RuntimeContainer
    const network = {} as ServiceNetwork

    expect(serviceRows([web, api], new Map([['web', network]]))).toEqual([{ container: web, network }])
  })
})
