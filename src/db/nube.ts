// src/db/nube.ts
// Acceso a Supabase. La nube solo ve: metadatos públicos (región, categoría,
// fecha, estado) + blobs cifrados (AES-256-GCM) que no puede leer.
import { supabase } from './supabaseClient';

export interface BlobNube {
  id?: string;
  case_id: string;
  region: string;
  categoria: string;
  fecha: string;
  estado?: string;
  datos_cifrados: any;        // sobre E2EE { iv, ciphertext }
  documentos_cifrados?: any;  // adjuntos ya cifrados en el dispositivo
}

let sesionPromesa: Promise<void> | null = null;

/**
 * Cada dispositivo obtiene una identidad anónima (Supabase Anonymous Sign-Ins).
 * Sirve para que solo el dispositivo que creó un caso pueda modificarlo (RLS).
 * Si no está habilitado en el proyecto, sigue con la clave anónima.
 */
export function asegurarSesion(): Promise<void> {
  if (!sesionPromesa) {
    sesionPromesa = (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) return;
        const { error } = await supabase.auth.signInAnonymously();
        if (error) console.warn('Sesión anónima no disponible:', error.message);
      } catch (e) {
        console.warn('No se pudo iniciar sesión anónima:', e);
        sesionPromesa = null; // reintentar en la próxima sincronización
      }
    })();
  }
  return sesionPromesa;
}

/** Inserta o actualiza (por case_id) un lote de casos cifrados. */
export async function subirCasosANube(casos: BlobNube[]) {
  await asegurarSesion();
  const { error } = await supabase
    .from('casos_nube')
    .upsert(casos, { onConflict: 'case_id' });
  if (error) throw error;
}

export interface EstadisticasRed {
  total: number | null;                              // null = agrupado (<5)
  porRegion: { nombre: string; cantidad: number | null }[];
  porCategoria: { nombre: string; cantidad: number | null }[];
}

/**
 * Estadísticas de la red con K-anonimato (k=5) calculado EN EL SERVIDOR
 * (función estadisticas_red en supabase/schema.sql): el navegador nunca
 * descarga filas individuales.
 */
export async function obtenerEstadisticasRed(): Promise<EstadisticasRed> {
  await asegurarSesion();
  const { data, error } = await supabase.rpc('estadisticas_red');
  if (error) throw error;
  return {
    total: data?.total ?? null,
    porRegion: data?.por_region ?? [],
    porCategoria: data?.por_categoria ?? [],
  };
}
