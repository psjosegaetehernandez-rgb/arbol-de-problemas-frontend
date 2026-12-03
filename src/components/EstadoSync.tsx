// src/components/EstadoSync.tsx
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { sincronizarPendientes, suscribirEstadoSync } from '../db/sync';

export function useEstadoSync() {
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  const [sincronizando, setSincronizando] = useState(false);
  const pendientes = useLiveQuery(
    () => db.casos.where('syncEstado').anyOf('pendiente', 'error').count(), [], 0);
  const conError = useLiveQuery(
    () => db.casos.where('syncEstado').equals('error').count(), [], 0);

  useEffect(() => {
    const on = () => setEnLinea(true);
    const off = () => setEnLinea(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    const baja = suscribirEstadoSync(setSincronizando);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      baja();
    };
  }, []);

  return { enLinea, sincronizando, pendientes, conError };
}

/** Indicador compacto para la cabecera. */
export default function EstadoSync() {
  const { enLinea, sincronizando, pendientes, conError } = useEstadoSync();

  let texto = '☁️ Todo sincronizado';
  let color = '#16a34a';
  if (!enLinea) { texto = `📴 Sin conexión${pendientes ? ` · ${pendientes} pendiente(s)` : ''}`; color = '#ca8a04'; }
  else if (sincronizando) { texto = '🔄 Sincronizando…'; color = '#0284c7'; }
  else if (conError) { texto = `⚠️ ${conError} con error · reintentando`; color = '#dc2626'; }
  else if (pendientes) { texto = `⏳ ${pendientes} pendiente(s)`; color = '#ca8a04'; }

  return (
    <button
      onClick={() => sincronizarPendientes()}
      title="Toca para sincronizar ahora"
      style={{ background: 'transparent', border: `1px solid ${color}`, color, borderRadius: 999,
        padding: '0.25rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer', marginRight: '0.75rem' }}>
      {texto}
    </button>
  );
}
