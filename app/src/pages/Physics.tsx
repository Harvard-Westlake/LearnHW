import { Link } from 'react-router-dom'

export default function Physics() {
  return (
    <main className="page">
      <div className="container widgets-page">
        <h1 className="h1">Physics</h1>
        <h2 className="h5 eyebrow" style={{ marginTop: '2rem' }}>Electricity &amp; Magnetism</h2>
        <div className="widgets-grid">
          <Link className="widget-card" to="/physics/electric-field">
            <div className="title-row">
              <h3>Electric Field &amp; Gauss’s Law</h3>
            </div>
            <p>Explore the planned workspace for uniform charge distributions, Gaussian surfaces, and electric fields.</p>
            <p className="muted">Layout preview · Interactive features coming next.</p>
            <span className="button">Open Preview</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
