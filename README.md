# Árbol de Problemas — Red Nacional de Migrantes y Promigrantes

PWA Local-First con cifrado E2EE (AES-256-GCM + PBKDF2) y respaldo en la nube (Supabase).
Los relatos y datos personales se cifran en el dispositivo; la nube solo ve metadatos
(región, categoría, fecha, estado) y blobs ilegibles. Las estadísticas usan K-anonimato (k=5).

## 1. Preparar Supabase (una sola vez)
1. Authentication → Providers → habilitar **Anonymous sign-ins**.
2. SQL Editor → pegar y ejecutar `supabase/schema.sql`.
   (Si había casos de prueba: ejecutar antes `truncate public.casos_nube;`)

## 2. Probar en local
```bash
npm install
npm run dev          # desarrollo
npm run build && npm run preview   # prueba como en producción (con Service Worker)
```

## 3. Desplegar en Vercel
Conectar el repositorio (o `vercel --prod`). Build: `npm run build`, salida: `dist`.
`vercel.json` ya fuerza `no-cache` en `sw.js`/`index.html`, que es lo que evita que el
Service Worker quede atascado con versiones viejas.
Variables opcionales: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## 4. Instalar en Android
Abrir la URL en Chrome → menú ⋮ → *Instalar aplicación*.

## 5. Cómo sincroniza
- Cada caso se guarda primero en IndexedDB y queda **pendiente**.
- Se sube solo (sin tocar nada) al guardar, al recuperar internet, al volver a abrir la app
  y cada 60 s. El indicador de la cabecera muestra el estado; tocarlo fuerza la sincronización.
- Si no hay conexión, todo sigue funcionando y se sube cuando vuelva.
- El borrado local **no** borra la copia en la nube.

## 6. Entregar el proyecto (zip limpio)
```bash
npm run empaquetar        # Linux/macOS/Git Bash → entrega/arbol-de-problemas-AAAAMMDD-HHMM.zip
npm run empaquetar:win    # Windows PowerShell
```
Excluye `node_modules`, `dist`, `.env`, `.git` y otros zip.

## Forzar actualización en un teléfono que ya tenía la versión vieja
Chrome → ⋮ → Configuración del sitio → *Borrar datos* (¡exportar respaldo antes en
Configuración!), o desinstalar y volver a instalar la app. Desde esta versión no debería ser
necesario de nuevo.
