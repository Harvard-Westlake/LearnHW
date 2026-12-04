import { Link } from 'react-router-dom'
import '../widgets/physics/kinematics/kinematics.css'

export default function Physics() {
  return (
    <main className="page physics-page">
      <div className="container widgets-page">
        <h1 className="h1">Physics</h1>
        <h2 className="h5 eyebrow" style={{ marginTop: '2rem' }}>Interactive Tools</h2>
        <div className="widgets-grid">
          <Link className="widget-card" to="/physics/kinematics/">
            <div className="title-row"><h3>Kinematics Explorer</h3></div>
            <p>Explore one-dimensional motion, connect position, velocity, and acceleration graphs, and practice the four kinematic equations.</p>
            <span className="button">Open</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
