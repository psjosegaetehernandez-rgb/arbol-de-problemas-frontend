// src/components/RedNacional.tsx
import { useState, useEffect } from 'react';
import { obtenerEstadisticasRed, type EstadisticasRed } from '../db/nube';

const AGRUPADO = 'Agrupado (<5)';

export default function RedNacional() {
  const [stats, setStats] = useState<EstadisticasRed | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarDatos = async () => {
    setCargando(true);
    setError('');
    try {
      setStats(await obtenerEstadisticasRed());
    } catch (e: any) {
      console.error('Error al leer estadísticas de la nube:', e);
      setError('No se pudieron cargar las estadísticas. Revisa tu conexión o que supabase/schema.sql esté aplicado.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const celda = (n: number | null) => {
    const agrupado = n === null || n < 5;
    return (
      <strong style={agrupado ? { color: '#ca8a04', fontSize: '0.85em' } : {}}>
        {agrupado ? AGRUPADO : n}
      </strong>
    );
  };

  return (
    <section className="panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h2>Dashboard Red Nacional</h2>
          <p>Vista agregada de todos los dispositivos que han sincronizado casos.</p>
        </div>
        <button onClick={cargarDatos} className="boton-secundario" disabled={cargando}>
          {cargando ? 'Actualizando...' : '🔄 Actualizar Datos'}
        </button>
      </div>

      <div className="aviso" style={{ backgroundColor: '#eff6ff', borderColor: '#bfdbfe', color: '#1e3a8a', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1rem' }}>
        <strong>ℹ️ Servidor Ciego:</strong> Esta vista solo recibe conteos agregados con K-anonimato (k=5) calculados en el servidor. Los relatos están cifrados y son inaccesibles.
      </div>

      {error && <p className="vacio" style={{ color: '#dc2626' }}>{error}</p>}

      <div className="metricas" style={{ marginBottom: '2rem' }}>
        <article className="metrica">
          <div className="metrica-superior"><span>Casos Totales en la Red</span><span>☁️</span></div>
          {stats ? celda(stats.total) : <strong>—</strong>}
          <small>Sincronizados desde los dispositivos</small>
        </article>
      </div>

      <div className="paneles">
        <section className="panel" style={{ boxShadow: 'none', border: '1px solid #e5e7eb' }}>
          <h3>Distribución por Región</h3>
          {cargando && <p>Consultando la nube...</p>}
          {!cargando && !error && stats && stats.porRegion.length === 0 && <p className="vacio">No hay datos sincronizados aún.</p>}
          {stats?.porRegion.map(r => (
            <div className="fila-region" key={r.nombre}><span>{r.nombre}</span>{celda(r.cantidad)}</div>
          ))}
        </section>

        <section className="panel" style={{ boxShadow: 'none', border: '1px solid #e5e7eb' }}>
          <h3>Distribución por Categoría</h3>
          {stats?.porCategoria.map(c => (
            <div className="fila-region" key={c.nombre}><span>{c.nombre}</span>{celda(c.cantidad)}</div>
          ))}
        </section>
      </div>
    </section>
  );
}
