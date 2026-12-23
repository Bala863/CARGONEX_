import { Component } from 'react'
import { Box } from 'lucide-react'

function hasWebGL() {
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

export default class SceneWrapper extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError || !hasWebGL()) {
      return (
        <div className="fallback-3d">
          <Box size={42} color="#00E5FF" />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem', color: '#F5F7FF' }}>
            3D Scene Fallback Active
          </div>
          <div style={{ maxWidth: 420, fontSize: '0.84rem', color: '#A3ADD0' }}>
            {this.props.fallback ||
              'WebGL is unavailable on this device. All AI forecasting, OR-Tools fleet optimization, and analytics remain fully operational.'}
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
