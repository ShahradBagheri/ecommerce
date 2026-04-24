import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught error in component tree:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center text-red-700 dark:text-red-300">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="mt-2">Please refresh the page or check the console for details.</p>
          {this.state.error && <pre className="mt-4 whitespace-pre-wrap text-left">{this.state.error.message}</pre>}
        </div>
      )
    }

    return this.props.children
  }
}
