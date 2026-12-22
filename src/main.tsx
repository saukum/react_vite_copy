import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// «Фотостудия» — страница владельца: покупателям её код не загружается
const Studio = lazy(() =>
  import('./components/Studio').then((module) => ({ default: module.Studio })),
)
const isStudio = location.pathname.replace(/\/+$/, '') === '/studio'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isStudio ? (
      <Suspense fallback={null}>
        <Studio />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
