import { StudioScreen } from '@blacksmith/apps-sdk/screen'
import { renderHook, waitFor } from '@testing-library/react'
import { useConnectedStudio } from '../root/use-connected-studio'

describe('useConnectedStudio', () => {
  afterEach(() => vi.restoreAllMocks())

  it('should say it failed when Studio refuses the connection', async () => {
    vi.spyOn(StudioScreen, 'connect').mockRejectedValue(new Error('refused'))
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const { result } = renderHook(() => useConnectedStudio())

    await waitFor(() => expect(result.current.failed).toBe(true))
    expect(result.current.value).toBeNull()
  })

  it('should close a connection that comes after the screen is gone', async () => {
    let answer: (screen: StudioScreen) => void = () => undefined
    vi.spyOn(StudioScreen, 'connect').mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const close = vi.fn()

    const { unmount } = renderHook(() => useConnectedStudio())
    unmount()
    answer({ close } as unknown as StudioScreen)

    await waitFor(() => expect(close).toHaveBeenCalled())
  })
})
