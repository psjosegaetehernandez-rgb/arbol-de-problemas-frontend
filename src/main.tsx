import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import { iniciarSincronizacionAutomatica } from './db/sync'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service Worker con actualización automática.
// Con registerType 'autoUpdate' + skipWaiting + clientsClaim, la versión nueva
// se activa sola y la página se recarga una vez. Aquí solo forzamos a revisar
// con frecuencia si hay una versión nueva (si no, el navegador lo hace cada ~24 h).
if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registro) {
      if (!registro) return
      const buscarActualizacion = () => {
        if (navigator.onLine) registro.update().catch(() => {})
      }
      setInterval(buscarActualizacion, 30 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') buscarActualizacion()
      })
    },
    onRegisterError(error) {
      console.warn('Error registrando el Service Worker:', error)
    },
  })
}

// Sincronización automática de casos cifrados hacia la nube (Supabase).
iniciarSincronizacionAutomatica()
