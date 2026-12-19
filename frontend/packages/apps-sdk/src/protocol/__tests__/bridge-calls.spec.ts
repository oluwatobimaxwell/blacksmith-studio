import { apiRequestOf, toolCallOf } from '../bridge-calls'

describe('apiRequestOf', () => {
  it('should take a method Studio makes and a relative path', () => {
    expect(apiRequestOf({ method: 'PATCH', path: 'tickets/t1/', body: { title: 'x' } })).toEqual({
      method: 'PATCH',
      path: 'tickets/t1/',
      body: { title: 'x' },
    })
  })

  it('should refuse other methods and absolute paths', () => {
    expect(apiRequestOf({ method: 'DELETE', path: 'tickets/' })).toBeNull()
    expect(apiRequestOf({ method: 'GET', path: '/api/users/' })).toBeNull()
    expect(apiRequestOf({ method: 'GET', path: '' })).toBeNull()
    expect(apiRequestOf(null)).toBeNull()
  })
})

describe('toolCallOf', () => {
  it('should read the tool and its arguments, with none given as empty', () => {
    expect(toolCallOf({ name: 'move_plan', arguments: { to: 'Q2' } })).toEqual({
      name: 'move_plan',
      arguments: { to: 'Q2' },
    })
    expect(toolCallOf({ name: 'list_plans', arguments: [1] })).toEqual({ name: 'list_plans', arguments: {} })
    expect(toolCallOf({ arguments: {} })).toBeNull()
  })
})
