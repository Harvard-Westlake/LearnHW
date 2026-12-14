// Static reference graph for Q = +1 nC and R = 1 m; selection is not enabled yet.

function FieldGraph() {
  return (
    <section className="panel graph-panel">
      <div className="panel-head">
        <h2 data-step="3">Field magnitude vs. distance</h2>
        <span className="small">Exterior observation</span>
      </div>
      <svg className="graph" viewBox="0 0 550 245" role="img" aria-labelledby="ef-graph-title ef-graph-description">
        <title id="ef-graph-title">Field magnitude against distance for the solid sphere</title>
        <desc id="ef-graph-description">The field rises linearly from zero to 8.988 newtons per coulomb at the one meter material boundary, then decreases with inverse square distance. At 1.5 meters, the field is 3.994 newtons per coulomb.</desc>
        <g stroke="#000" strokeOpacity=".08">
          <path d="M60 52H495M60 116H495" />
        </g>
        <path d="M60 30V180H505" fill="none" stroke="black" />
        <path d="M205 32V180" stroke="black" strokeDasharray="5 5" />
        <text x="215" y="37">R</text>
        <text x="13" y="23">E (N/C)</text>
        <g fontSize="13">
          <text x="32" y="185">0</text>
          <text x="25" y="121">5</text>
          <text x="25" y="57">10</text>
          <text x="57" y="204">0</text>
          <text x="201" y="204">1</text>
          <text x="346" y="204">2</text>
          <text x="491" y="204">3</text>
          <text x="365" y="232">Distance from center (m)</text>
        </g>
        <path d="M60.00,180.00 L67.25,174.25 L74.50,168.50 L81.75,162.74 L89.00,156.99 L96.25,151.24 L103.50,145.49 L110.75,139.73 L118.00,133.98 L125.25,128.23 L132.50,122.48 L139.75,116.72 L147.00,110.97 L154.25,105.22 L161.50,99.47 L168.75,93.72 L176.00,87.96 L183.25,82.21 L190.50,76.46 L197.75,70.71 L205.00,64.95 L212.25,75.65 L219.50,84.92 L226.75,93.01 L234.00,100.11 L241.25,106.37 L248.50,111.93 L255.75,116.87 L263.00,121.30 L270.25,125.28 L277.50,128.87 L284.75,132.11 L292.00,135.06 L299.25,137.74 L306.50,140.19 L313.75,142.43 L321.00,144.49 L328.25,146.39 L335.50,148.13 L342.75,149.74 L350.00,151.24 L357.25,152.62 L364.50,153.91 L371.75,155.11 L379.00,156.23 L386.25,157.27 L393.50,158.25 L400.75,159.17 L408.00,160.03 L415.25,160.83 L422.50,161.59 L429.75,162.31 L437.00,162.98 L444.25,163.62 L451.50,164.22 L458.75,164.79 L466.00,165.33 L473.25,165.84 L480.50,166.32 L487.75,166.78 L495.00,167.22" fill="none" stroke="#539ADC" strokeWidth="3" />
        <path d="M277.5 128.87V180" stroke="#EDA300" strokeDasharray="4 4" />
        <circle cx="277.5" cy="128.87" r="5" fill="#EDA300" stroke="black" strokeWidth="1.5" />
        <text x="293" y="116">r = 1.5 m</text>
      </svg>
      <div className="legend">
        <span><i className="line" aria-hidden="true"></i>Field magnitude</span>
        <span>● Gold point: observation</span>
        <span>Dashed black: material boundary</span>
      </div>
      <div className="graph-tools">
        <label className="check">
          <input type="checkbox" disabled />Lock axes</label>
        <button disabled>Fit graph</button>
      </div>
    </section>
  )
}

export default FieldGraph
