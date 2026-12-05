import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Dashboard } from './pages/Dashboard'
import '@fontsource/shantell-sans/600.css'
import '@fontsource-variable/archivo'
import './styles.css'

// The editor carries the renderer, the panel rows and the encoder; the list of videos needs none of them.
const Editor = lazy(() => import('./pages/Editor').then((m) => ({ default: m.Editor })))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/p/:id" element={<Suspense fallback={null}><Editor /></Suspense>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
