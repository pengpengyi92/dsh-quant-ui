import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import IDE from './IDE.tsx'
const classic = new URLSearchParams(location.search).has('classic')
if (classic) void import('./styles.css')
else void import('./ide.css')

// 诊断层：任何运行时错误直接显示在页面上（避免白屏 + 快速定位）
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <pre style={{ padding: 32, color: '#c0392b', fontFamily: 'Menlo, monospace', fontSize: 13 }}>
          {'UI 运行时错误:\n\n' + (this.state.error.stack ?? String(this.state.error))}
        </pre>
      )
    }
    return this.props.children
  }
}

window.addEventListener('error', (e) => {
  const el = document.getElementById('root')
  if (el && el.children.length === 0) {
    el.textContent = String(e.message)
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>{classic ? <App /> : <IDE />}</ErrorBoundary>
  </StrictMode>,
)
