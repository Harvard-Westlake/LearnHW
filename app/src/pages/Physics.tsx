import { Link } from 'react-router-dom'

export default function Physics() {
  return <main className="page"><div className="container widgets-page">
    <h1 className="h1">Physics</h1>
    <h2 className="h5 eyebrow" style={{ marginTop: '2rem' }}>Interactive Tools</h2>
    <div className="widgets-grid"><Link className="widget-card" to="/physics/circuit-explorer">
      <div className="title-row"><h3>Circuit Explorer</h3></div>
      <p>Place resistors to build custom circuits with automatically connected wires. Explore resistance, voltage, and current in mixed series and parallel paths.</p>
      <span className="button">Open</span>
    </Link></div>
  </div></main>
}
