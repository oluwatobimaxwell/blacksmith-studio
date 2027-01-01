import { Component, type ComponentType, type ErrorInfo, type ReactNode } from 'react'
import type { ScreenErrorPageProps } from './screen-error-page-props'

interface Props {
  page: ComponentType<ScreenErrorPageProps>
  /** Told of each error caught, so Studio hears of it. */
  onError: (error: unknown) => void
  children: ReactNode
}

interface State {
  error: unknown
  hasError: boolean
}

/** Round an app that is one component: an error while drawing it shows the error page in its place, and trying again
 *  draws it afresh. */
export class ScreenErrorBoundary extends Component<Props, State> {
  state: State = { error: null, hasError: false }

  static getDerivedStateFromError(error: unknown): State {
    return { error, hasError: true }
  }

  componentDidCatch(error: unknown, _info: ErrorInfo) {
    this.props.onError(error)
  }

  private readonly retry = () => this.setState({ error: null, hasError: false })

  render() {
    const Page = this.props.page
    return this.state.hasError ? <Page error={this.state.error} retry={this.retry} /> : this.props.children
  }
}
