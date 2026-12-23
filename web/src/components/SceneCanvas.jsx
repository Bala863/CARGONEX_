import { Component } from 'react'
import { Box } from 'lucide-react'

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

export default class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError || !isWebGLAvailable()) {
      return (
        <div className="fallback-box">
          <Box size={40} color="#00d4ff" />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', color: '#fff' }}>
            3D Visualization Fallback Mode
          </div>
          <div style={{ fontSize: '0.82rem', maxWidth: 420, color: '#94a3b8' }}>
            {this.props.fallbackMessage ||
              'WebGL rendering is unavailable on this browser/device. All AI forecasting, OR-Tools optimization, and analytics remain fully functional.'}
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
