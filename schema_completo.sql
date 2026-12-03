-- 1. Crear la tabla principal para los casos sincronizados
CREATE TABLE IF NOT EXISTS public.casos_nube (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    case_id TEXT NOT NULL,
    region TEXT NOT NULL,
    categoria TEXT NOT NULL,
    fecha TEXT NOT NULL,
    datos_cifrados JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Habilitar Seguridad a Nivel de Fila (RLS)
ALTER TABLE public.casos_nube ENABLE ROW LEVEL SECURITY;

-- 3. Crear políticas permisivas para la fase de MVP (Permite todo a usuarios anónimos y autenticados)
-- Nota: En producción esto se puede restringir más, pero para la PWA funcionar, necesitamos que la app pueda leer y escribir.
DROP POLICY IF EXISTS "Permitir lectura a todos" ON public.casos_nube;
CREATE POLICY "Permitir lectura a todos" 
ON public.casos_nube FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir insercion a todos" ON public.casos_nube;
CREATE POLICY "Permitir insercion a todos" 
ON public.casos_nube FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir actualizacion a todos" ON public.casos_nube;
CREATE POLICY "Permitir actualizacion a todos" 
ON public.casos_nube FOR UPDATE 
USING (true) 
WITH CHECK (true);

-- 4. Crear un índice para búsquedas rápidas por ID de caso
CREATE INDEX IF NOT EXISTS idx_casos_nube_case_id ON public.casos_nube(case_id);
