import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../index.css'
import '../../secondary.css'
import TaylorSeriesExplorer from '../../widgets/math/taylor-series-explorer'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TaylorSeriesExplorer />
  </StrictMode>,
)
