# Guía de despliegue — Bonho · Lluvia de ideas

De cero a producción. Cada comando está escrito tal cual hay que ejecutarlo.

Los bloques marcados `PowerShell` son para Windows; los marcados `bash` para macOS, Linux o Git Bash. Solo cambia la sintaxis, no los pasos.

**Tiempo estimado:** 25 minutos la primera vez.

---

## Antes de empezar

| Necesitas | Comprobación |
|---|---|
| Node.js 20 o superior | `node -v` |
| npm | `npm -v` |
| Una cuenta en [supabase.com](https://supabase.com) | — |
| Una cuenta en [vercel.com](https://vercel.com) | — |

### Dos reglas que no se negocian

1. **La clave `service_role` de Supabase salta todas las protecciones de la base de datos.** Solo vive en tu `.env.local` y en las variables de entorno de Vercel. Nunca en un commit, un chat, un log o una captura de pantalla.
2. **Este repositorio es público.** Todo lo que escribas en un fichero versionado lo lee cualquiera. `.env.local` está en `.gitignore` justo por eso.

Si alguna clave se expone alguna vez, el orden es siempre: **rotarla primero** en el panel del proveedor, y limpiar el historial después. Borrar el commit no salva la clave: sigue en los forks, en las réplicas y en el archivo público de GitHub. Los escáneres automáticos la encuentran en minutos.

---

## Paso 1 · Crear el proyecto en Supabase

1. Entra en [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Nombre: `bonho-lluvia-de-ideas`.
3. Contraseña de la base de datos: genérala con el botón y **guárdala en tu gestor de contraseñas**. No la vas a necesitar para esta app, pero la necesitarás si algún día entras por SQL directo.
4. Región: la más cercana a tus empleados (`eu-west-3` si estáis en España).
5. Espera a que el proyecto termine de aprovisionarse (1-2 minutos).

---

## Paso 2 · Crear el esquema

En el panel de Supabase: **SQL Editor** → **New query**.

Abre el fichero [`supabase/schema.sql`](supabase/schema.sql) de este repositorio, **copia todo su contenido**, pégalo en el editor y pulsa **Run**.

Eso crea:

| Objeto | Para qué |
|---|---|
| `public.ideas` | Las ideas, con restricciones de longitud y coherencia |
| `public.rate_limits` + `hit_rate_limit()` | Freno a la fuerza bruta y al spam |
| `public.admin_audit` | Registro de accesos, cambios y borrados |
| `public.keepalive` | Fila que toca el cron diario |
| Bucket `idea-audios` | Privado, 2 MB por fichero, solo formatos de audio |

Las cuatro tablas quedan con **RLS activado y cero políticas**. Es deliberado: nadie entra desde fuera. Solo el servidor, con la clave `service_role`.

### Verifica que ha quedado bien

Ejecuta esto en el mismo SQL Editor:

```sql
-- Las cuatro tablas deben devolver rowsecurity = true
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- Debe devolver exactamente 0
select count(*) as politicas
from pg_policies
where schemaname = 'public';

-- El bucket debe ser privado (public = false)
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'idea-audios';
```

Resultado esperado:

```
tablename     | rowsecurity
--------------+------------
admin_audit   | t
ideas         | t
keepalive     | t
rate_limits   | t

politicas
---------
0

id           | public | file_size_limit | allowed_mime_types
-------------+--------+-----------------+------------------------------------------------
idea-audios  | f      | 2097152         | {audio/webm,audio/mp4,audio/ogg,audio/mpeg}
```

Si `politicas` no da `0`, o alguna tabla da `f` en `rowsecurity`, **para y revísalo**. Una tabla sin RLS en el esquema `public` es una tabla que cualquiera lee desde internet.

### Deja el Security Advisor a cero

**Advisors** → **Security Advisor**. Debe estar sin avisos. Cada aviso es una puerta.

---

## Paso 3 · Copiar las claves

En Supabase: **Project Settings** → **API**.

Necesitas dos valores:

| Campo en el panel | Variable |
|---|---|
| Project URL | `SUPABASE_URL` |
| `service_role` (Reveal) — o `sb_secret_...` en proyectos nuevos | `SUPABASE_SERVICE_ROLE_KEY` |

> La clave `anon` **no se usa en esta app**. El navegador no habla con Supabase.

---

## Paso 4 · Configurar el entorno local

Genera los dos secretos propios de la app:

```bash
node -e "console.log('ADMIN_SESSION_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

Crea `.env.local` en la raíz del proyecto (si no existe ya) con este contenido:

```ini
SUPABASE_URL=https://TU-PROYECTO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=pega-aqui-la-clave-service-role

ADMIN_CODE=1234
ADMIN_SESSION_SECRET=pega-aqui-el-primer-valor-generado
CRON_SECRET=pega-aqui-el-segundo-valor-generado
```

Ninguna lleva prefijo `VITE_`, y eso es lo que impide que Vite las incruste en el JavaScript que descarga el navegador.

Comprueba que `.env.local` no está versionado:

```bash
git check-ignore -v .env.local
# Debe responder:  .gitignore:9:.env.*    .env.local
```

---

## Paso 5 · Probar en local antes de desplegar

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` y recorre el flujo entero:

- [ ] Envías una idea escrita → ves la nube subir → aparece la pantalla de éxito.
- [ ] Envías una idea con audio (grabado y subido desde el móvil).
- [ ] Entras en `/admin` con tu `ADMIN_CODE`.
- [ ] Ves las dos ideas, reproduces el audio, destacas una.
- [ ] Eliminas una y desaparece.
- [ ] Consola del navegador: **cero errores**.

> Si `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` están vacíos, la app arranca en **modo previsualización** con datos en memoria y te avisa en el terminal. Es normal, pero significa que **no estás probando contra Supabase**. Rellena las variables.

Comprueba también que el bucket recibió el audio: Supabase → **Storage** → `idea-audios` → carpeta `ideas/`.

---

## Paso 6 · Compilar y auditar

```bash
npm run build
```

El build ejecuta un escáner sobre `dist/` y **falla si encuentra un secreto**. Debe terminar con:

```
✅ Bundle limpio: ningún secreto cruzó al cliente.
```

Si en su lugar ves `🔴 BRECHA CRÍTICA`, no despliegues: saca el secreto del cliente y **rota la clave expuesta**.

---

## Paso 7 · Elegir un código de administración de verdad

`1234` vale para tu portátil. **En producción, no.** Son 10 000 combinaciones y este repositorio es público.

```bash
node -e "console.log(require('crypto').randomBytes(6).toString('hex'))"
# ejemplo de salida: 7f3a9c1e8b04
```

Ese es el valor que pondrás en `ADMIN_CODE` en Vercel. Guárdalo en el gestor de contraseñas del equipo, no en un WhatsApp.

---

## Paso 8 · Desplegar en Vercel

### 8.1 Instalar y autenticarse

```bash
npm i -g vercel
vercel login
```

Alternativa con token (útil en CI). Crea uno en `vercel.com/account/tokens`:

```powershell
# PowerShell
$env:VERCEL_TOKEN = "tu-token"
```

```bash
# bash
export VERCEL_TOKEN="tu-token"
```

Con token, añade `--token=$VERCEL_TOKEN` a cada comando.

### 8.2 Enlazar el proyecto

```bash
vercel link --yes
```

### 8.3 Cargar las variables de entorno

`vercel env add` te pide el valor por teclado y **no lo muestra en pantalla**. Ejecuta los cinco comandos y pega cada valor cuando lo pida:

```bash
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add ADMIN_CODE production
vercel env add ADMIN_SESSION_SECRET production
vercel env add CRON_SECRET production
```

Si además quieres que funcionen los despliegues de vista previa (cada rama), repite con `preview`:

```bash
vercel env add SUPABASE_URL preview
vercel env add SUPABASE_SERVICE_ROLE_KEY preview
vercel env add ADMIN_CODE preview
vercel env add ADMIN_SESSION_SECRET preview
vercel env add CRON_SECRET preview
```

> Usa un `ADMIN_CODE` distinto en `preview`. Los despliegues de rama tienen URL pública.

Comprueba que están las cinco:

```bash
vercel env ls
```

### 8.4 Desplegar

```bash
vercel deploy --prod --yes
```

Al terminar te da la URL de producción. Anótala.

> Si el deploy falla con `COMMIT_AUTHOR_REQUIRED`, el email del commit no está asociado a tu cuenta de Vercel:
> ```bash
> git config user.email "el-email-de-tu-cuenta-vercel"
> ```

---

## Paso 9 · Verificar producción

Sustituye `TU-APP` por tu dominio real.

### El cron anti-inactividad responde, pero solo a quien debe

```bash
# Sin credencial: debe responder 401
curl -i https://TU-APP.vercel.app/api/keep-alive

# Con la credencial correcta: debe responder {"ok":true,...}
curl -i -H "Authorization: Bearer TU_CRON_SECRET" https://TU-APP.vercel.app/api/keep-alive
```

Si el primero devuelve `{"ok":true}`, el endpoint está abierto: revisa que `CRON_SECRET` existe en Vercel.

Vercel envía esa cabecera automáticamente en cada ejecución programada. El plan gratuito ejecuta el cron **una vez al día**, que es suficiente para que Supabase no pause el proyecto por inactividad (lo hace a los ~7 días).

### El panel no se abre sin sesión

```bash
# Debe responder 401
curl -i https://TU-APP.vercel.app/api/admin/ideas

# Debe responder 403 (falta la cabecera anti-CSRF)
curl -i -X POST -H "content-type: application/json" \
  -d '{"code":"1234"}' https://TU-APP.vercel.app/api/admin/login
```

### No hay secretos en el JavaScript servido

Abre la web, pulsa **F12 → Sources**, y busca `service_role` y `eyJhbGci`. No debe aparecer nada. El escáner del build ya lo comprueba, pero míralo una vez con tus ojos.

### Las cabeceras de seguridad están puestas

```bash
curl -sI https://TU-APP.vercel.app | findstr /i "content-security-policy strict-transport x-frame"
```

```bash
# bash
curl -sI https://TU-APP.vercel.app | grep -i -E "content-security-policy|strict-transport|x-frame"
```

### El flujo completo, en un móvil real

- [ ] Enviar una idea escrita.
- [ ] Grabar un audio y enviarlo (el micrófono necesita HTTPS: en producción lo tienes).
- [ ] Subir un audio desde la galería del teléfono.
- [ ] Entrar en `/admin` con el código nuevo.
- [ ] Reproducir el audio, destacar, eliminar.

---

## Paso 10 · Entregar

Sube el enlace de producción a la ficha del trabajo en el CRM de NEXVRA, campo **Entrega**.

---

## Checklist final

**Base de datos**
- [ ] RLS activo en `ideas`, `rate_limits`, `admin_audit` y `keepalive`.
- [ ] `select count(*) from pg_policies where schemaname='public'` devuelve `0`.
- [ ] Bucket `idea-audios` privado, 2 MB, allowlist de MIME.
- [ ] Security Advisor sin avisos.
- [ ] Point-in-time recovery activado (plan Pro) o backups comprobados.

**Secretos**
- [ ] `.env.local` no está versionado (`git check-ignore .env.local`).
- [ ] `npm run build` termina con «Bundle limpio».
- [ ] Ninguna variable lleva prefijo `VITE_`.
- [ ] `ADMIN_CODE` en producción **no** es `1234`.
- [ ] `ADMIN_SESSION_SECRET` y `CRON_SECRET` son distintos entre sí y aleatorios.

**Aplicación**
- [ ] `/api/admin/ideas` sin sesión → 401.
- [ ] `/api/admin/login` sin la cabecera propia → 403.
- [ ] `/api/keep-alive` sin credencial → 401.
- [ ] Cabeceras CSP, HSTS y `X-Frame-Options` presentes.
- [ ] Cero errores en la consola del navegador.
- [ ] Responsive comprobado en móvil, tablet y escritorio.

---

## Problemas frecuentes

**«Demasiados intentos» al entrar en `/admin` recién instalado.**
El limitador de intentos vive en la tabla `rate_limits`. Si Supabase no responde, el limitador **deniega por defecto** en lugar de dejar pasar, y el mensaje que ve el usuario es ese. Revisa `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Es deliberado: no damos pistas sobre el estado del backend.

Para desbloquearte a mano después de fallar el código cinco veces:

```sql
delete from public.rate_limits where bucket like 'login:%';
```

**El micrófono no funciona.**
`getUserMedia` exige un contexto seguro. Funciona en `https://` y en `http://localhost`, pero no en una IP de red local por HTTP.

**El audio subido se rechaza.**
Solo se aceptan `webm`, `ogg`, `m4a`/`mp4` y `mp3`, con un máximo de 2 minutos y 2 MB. El servidor verifica la **firma binaria** del fichero, no la extensión ni la etiqueta que declara el navegador.

**Supabase pausó el proyecto.**
Reactívalo desde el panel y comprueba que el cron corre: Vercel → tu proyecto → **Cron Jobs**. Debe haber una ejecución diaria a las 06:00 UTC.

**Quiero ver quién ha entrado o borrado algo.**

```sql
select at, event, ip_hash, detail
from public.admin_audit
order by at desc
limit 50;
```

La IP se guarda hasheada: sirve para correlacionar intentos, no para identificar a una persona.

---

## Cuando llegue el momento de las cuentas reales

El código compartido no dice **quién** entró, y quien lo sabe lo sabe para siempre. Cuando paséis a cuentas por terminal:

1. Activa Supabase Auth (email + contraseña, con confirmación de email).
2. Sustituye [`api/admin/login.js`](api/admin/login.js) por el intercambio de sesión de Supabase.
3. Cambia `guardAdmin()` en [`api/_lib/session.js`](api/_lib/session.js) para que verifique el JWT y consulte el rol en una tabla propia.
4. **Nunca leas el rol de `user_metadata`**: ese campo lo edita el propio usuario y se autoconcedería `admin`. Usa `app_metadata` o una tabla `admins` con su RLS.

El resto de la app no se entera. Ningún componente de React sabe hoy si eres administrador: se lo pregunta al servidor en cada petición.
