import { Component, type ReactNode } from 'react'

export default class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="empty-state" role="alert">
        <h1>We couldn’t open this page</h1>
        <p>Please refresh. If you just ordered, check your purchase history before trying again.</p>
        <button className="primary-button" onClick={() => window.location.reload()}>
          Reload
        </button>
        <a href="/">Return home</a>
      </main>
    )
  }
}
