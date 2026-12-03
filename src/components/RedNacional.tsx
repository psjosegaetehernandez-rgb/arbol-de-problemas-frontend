// src/components/RedNacional.tsx
import { useState, useEffect } from 'react';
import { supabase } from '../db/supabaseClient';

export default function RedNacional() {
  const [datos, setDatos] = useState<any>(null);
  const [cargando, setCargando] = useState(true);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const { data, error } = await supabase.rpc('estadisticas_red');
      if (error) throw error;
      setDatos(data);
    } catch (err) {
      console.error("Error al leer estadísticas de la nube:", err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const total = datos?.total || 0;
  const regiones = datos?.regiones || [];
  const categorias = datos?.categorias || [];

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

      <div className="metricas" style={{ marginBottom: '2rem' }}>
        <article className="metrica">
          <div className="metrica-superior"><span>Casos Totales en la Red</span><span>☁️</span></div>
          <strong style={{ color: (total > 0 && total < 5) ? '#ca8a04' : 'inherit' }}>
            {total > 0 && total < 5 ? 'Agrupado (<5)' : total}
          </strong>
          <small>Sincronizados desde los dispositivos</small>
        </article>
      </div>

      <div className="paneles">
        <section className="panel" style={{ boxShadow: 'none', border: '1px solid #e5e7eb' }}>
          <h3>Distribución por Región</h3>
          {cargando ? <p>Consultando la nube...</p> : null}
          {!cargando && regiones.length === 0 ? <p className="vacio">No hay datos sincronizados aún.</p> : null}
          {regiones.map((r: any) => (
            <div className="fila-region" key={r.nombre}>
              <span>{r.nombre}</span>
              <strong style={r.is_agrupado ? { color: '#ca8a04', fontSize: '0.85em' } : {}}>
                {r.cantidad}
              </strong>
            </div>
          ))}
        </section>

        <section className="panel" style={{ boxShadow: 'none', border: '1px solid #e5e7eb' }}>
          <h3>Distribución por Categoría</h3>
          {!cargando && categorias.length === 0 ? <p className="vacio">No hay datos sincronizados aún.</p> : null}
          {categorias.map((c: any) => (
            <div className="fila-region" key={c.nombre}>
              <span>{c.nombre}</span>
              <strong style={c.is_agrupado ? { color: '#ca8a04', fontSize: '0.85em' } : {}}>
                {c.cantidad}
              </strong>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
}
