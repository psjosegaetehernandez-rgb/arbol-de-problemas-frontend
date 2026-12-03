// src/db/sync.ts
// Motor de sincronización Local-First: IndexedDB -> Supabase.
// Sube solo los casos marcados "pendiente"; funciona offline y reintenta solo.
import { db, EVENTO_CAMBIO_LOCAL, type CasoLocal } from './database';
import { subirCasosANube, type BlobNube } from './nube';

const MAX_BYTES_DOCUMENTOS = 5 * 1024 * 1024; // adjuntos más pesados no se suben
const INTERVALO_MS = 60_000;
const LOTE = 20;

export interface ResultadoSync {
  subidos: number;
  fallidos: number;
  omitido?: 'sin-conexion' | 'en-curso';
  ultimoError?: string;
}

let enCurso = false;
const oyentes = new Set<(enCurso: boolean) => void>();

export function suscribirEstadoSync(fn: (enCurso: boolean) => void) {
  oyentes.add(fn);
  return () => { oyentes.delete(fn); };
}
function emitir() { oyentes.forEach(fn => fn(enCurso)); }

function aFilaNube(c: CasoLocal): BlobNube {
  const fila: BlobNube = {
    case_id: c.id,
    region: c.region,
    categoria: c.categoria,
    fecha: c.fecha,
    estado: c.estado,
    datos_cifrados: c.datosCifrados,
  };
  if (c.documentos?.length) {
    const tamano = JSON.stringify(c.documentos).length;
    if (tamano <= MAX_BYTES_DOCUMENTOS) fila.documentos_cifrados = c.documentos;
  }
  return fila;
}

export async function sincronizarPendientes(): Promise<ResultadoSync> {
  if (enCurso) return { subidos: 0, fallidos: 0, omitido: 'en-curso' };
  if (!navigator.onLine) return { subidos: 0, fallidos: 0, omitido: 'sin-conexion' };

  enCurso = true;
  emitir();
  let subidos = 0;
  let fallidos = 0;
  let ultimoError: string | undefined;

  try {
    // Reintenta también los que fallaron antes.
    const pendientes = (await db.casos
      .where('syncEstado').anyOf('pendiente', 'error').toArray())
      .filter(c => c.datosCifrados); // sin datos cifrados no hay nada que subir

    for (let i = 0; i < pendientes.length; i += LOTE) {
      const lote = pendientes.slice(i, i + LOTE);
      const versiones = new Map(lote.map(c => [c.id, c.actualizado]));
      try {
        await subirCasosANube(lote.map(aFilaNube));
        // Solo marca como sincronizado si no hubo ediciones mientras se subía.
        await db.transaction('rw', db.casos, async () => {
          for (const c of lote) {
            const actual = await db.casos.get(c.id);
            if (actual && actual.actualizado === versiones.get(c.id)) {
              await db.casos.update(c.id, {
                syncEstado: 'sincronizado',
                sincronizadoEn: new Date().toISOString(),
                syncError: undefined,
              });
            }
          }
        });
        subidos += lote.length;
      } catch (err: any) {
        fallidos += lote.length;
        ultimoError = err?.message || String(err);
        console.error('Error de sincronización:', err);
        await db.transaction('rw', db.casos, async () => {
          for (const c of lote) {
            const actual = await db.casos.get(c.id);
            if (actual && actual.actualizado === versiones.get(c.id)) {
              await db.casos.update(c.id, { syncEstado: 'error', syncError: ultimoError });
            }
          }
        });
      }
    }
  } finally {
    enCurso = false;
    emitir();
  }
  return { subidos, fallidos, ultimoError };
}

/** Dispara la sincronización al abrir, al recuperar conexión, al volver a la app, al guardar y cada minuto. */
export function iniciarSincronizacionAutomatica() {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const programar = (ms = 1500) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { sincronizarPendientes(); }, ms);
  };

  const alVolver = () => { if (document.visibilityState === 'visible') programar(500); };
  window.addEventListener('online', () => programar(500));
  window.addEventListener(EVENTO_CAMBIO_LOCAL, () => programar(1500));
  document.addEventListener('visibilitychange', alVolver);
  setInterval(() => programar(0), INTERVALO_MS);
  programar(1000);
}
