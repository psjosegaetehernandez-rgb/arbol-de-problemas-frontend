// src/db/database.ts
import Dexie, { type Table } from 'dexie';

export type EstadoSync = 'pendiente' | 'sincronizado' | 'error';

export interface CasoLocal {
  id: string;
  estado: string;
  fecha: string;
  region: string;
  categoria: string;
  datosCifrados?: any;
  documentos?: any[];
  // Control de sincronización con la nube
  syncEstado?: EstadoSync;
  actualizado?: string;      // ISO: última modificación local
  sincronizadoEn?: string;   // ISO: última subida exitosa
  syncError?: string;
}

export const db = new Dexie('ArbolDeProblemasDB') as Dexie & {
  casos: Table<CasoLocal>
};

db.version(1).stores({
  casos: 'id, estado, fecha, region, categoria'
});

// v2: agrega el índice syncEstado. Los casos que ya existen quedan "pendientes"
// para que se suban a la nube la próxima vez que haya conexión.
db.version(2).stores({
  casos: 'id, estado, fecha, region, categoria, syncEstado'
}).upgrade(tx =>
  tx.table('casos').toCollection().modify((c: CasoLocal) => {
    c.syncEstado = 'pendiente';
    c.actualizado = new Date().toISOString();
  })
);

export const EVENTO_CAMBIO_LOCAL = 'arbol:cambio-local';

/**
 * Guarda un caso en IndexedDB y lo marca como pendiente de sincronizar.
 * Avisa al motor de sincronización (src/db/sync.ts) para que suba el cambio.
 */
export async function guardarCasoLocal(caso: CasoLocal) {
  const res = await db.casos.put({
    ...caso,
    syncEstado: 'pendiente',
    actualizado: new Date().toISOString(),
    syncError: undefined,
  });
  window.dispatchEvent(new Event(EVENTO_CAMBIO_LOCAL));
  return res;
}

export async function obtenerCasosLocales() {
  return await db.casos.toArray();
}

/** ID único por dispositivo: evita que dos voluntarios generen el mismo código. */
export function generarIdCaso(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `CASO-${hex}`;
}
