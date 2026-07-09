# Bonho · Lluvia de ideas

App móvil (web) para que el equipo comparta ideas —escritas o grabadas en voz alta— y las lance a una nube común. Los administradores las ven todas desde `/admin`.

Construida con Vite + React + Tailwind, datos en Supabase, desplegada en Vercel.

> **¿Vas a desplegarla?** Sigue la [guía paso a paso](DESPLIEGUE.md). Está todo, comando a comando.

---

## Cómo está montada (y por qué)

El navegador **no tiene ninguna clave de Supabase**. Ni la `anon`. Toda la base de datos vive detrás de funciones serverless en `api/`.

```
Navegador  ──fetch──▶  /api/*  (Vercel)  ──service_role──▶  Supabase
   │                      │                                    │
   └─ 0 secretos          └─ valida, limita y autoriza         └─ RLS activo, 0 políticas
```

Esto no es celo excesivo: si el panel leyera las ideas con la clave pública, la política RLS tendría que permitir `select` a cualquier anónimo, y entonces **cualquiera podría descargarse todas las ideas del equipo con un `curl`**, viera o no la pantalla del código. La puerta del panel sería decorativa.

| Decisión | Motivo |
|---|---|
| Cero claves en el frontend | Todo lo que se compila en el bundle es público |
| RLS activo con cero políticas | Estado de reposo = nadie entra. `service_role` solo desde el servidor |
| Código admin en `ADMIN_CODE` (servidor) | Comparación *timing-safe*, nunca viaja al cliente |
| Sesión en cookie `__Host-` `HttpOnly` | Un XSS no puede leerla; `localStorage` sí se lee |
| Bucket de audios privado | Los audios se sirven con URL firmada que caduca en 1 h |
| Rate limit en Postgres | Las funciones serverless no tienen memoria entre invocaciones |
| El limitador falla **cerrado** | Si la base de datos no responde, se deniega; no se deja pasar |

---

## Puesta en marcha

### 1. Base de datos

En Supabase → **SQL Editor** → pega `supabase/schema.sql` entero y ejecútalo.

Crea la tabla `ideas`, el limitador, el registro de auditoría, la tabla `keepalive` y el bucket privado `idea-audios`.

Comprueba después, en el mismo editor:

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public';
select count(*) from pg_policies where schemaname = 'public';   -- debe dar 0
```

Y en **Advisors → Security Advisor**: cero avisos.

### 2. Variables de entorno

Ya existe un `.env.local` con `ADMIN_SESSION_SECRET` y `CRON_SECRET` generados. Solo faltan dos valores, que encuentras en Supabase → **Project Settings → API**:

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=   ← la clave `service_role` / `sb_secret_...`
```

> ⚠️ Esa clave salta RLS por diseño. No la pegues en un chat, un commit ni una captura. Si alguna vez se expone: **rota primero** en el panel de Supabase, limpia después.

### 3. Arrancar

```bash
npm install
npm run dev          # http://localhost:5173
```

Las funciones de `api/` se ejecutan en el propio servidor de Vite, con la misma firma que en Vercel. No hay un "solo falla en producción".

#### Modo previsualización (sin Supabase)

Si `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` están vacíos, `npm run dev` arranca con un **backend falso en memoria** ([`dev-preview-api.js`](dev-preview-api.js)) para poder recorrer la app entera: enviar ideas, ver la animación, entrar al panel con el código `1234` y cambiar estados. Los datos se pierden al reiniciar.

Se apaga solo en cuanto rellenas las dos variables. Y no es una puerta trasera:

- Solo lo carga el middleware de `vite dev`. Vercel compila con `vite build`, que nunca lo arranca.
- Vive en la raíz, no en `api/`, así que Vercel no lo despliega como función.
- No está en `src/`, así que no entra en el bundle del navegador.
- No modifica ni una línea de `api/`: las guardas reales siguen intactas.

Verificado tras cada build: `npm run build` escanea `dist/` y no encuentra rastro.

### 4. Desplegar

Todo el proceso, con cada comando y sus verificaciones, está en **[DESPLIEGUE.md](DESPLIEGUE.md)**.

En corto:

```bash
npm i -g vercel
vercel link --yes
vercel env add SUPABASE_URL production          # y las otras cuatro
vercel deploy --prod --yes
```

> En producción, `ADMIN_CODE` **no puede ser `1234`**: este repositorio es público. Genera uno con
> `node -e "console.log(require('crypto').randomBytes(6).toString('hex'))"`.

---

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | App + funciones de `api/` en local |
| `npm run build` | Compila **y aborta si hay un secreto en el bundle** |
| `npm run audit:bundle` | Solo el escaneo de secretos sobre `dist/` |

---

## Sistema de diseño

Todo sale del manual de marca de Bonho (documento interno, no versionado). Los tokens viven en dos sitios y en ninguno más:

- `tailwind.config.js` — colores, tipografía, espaciado, radios, breakpoints
- `src/theme/tokens.js` — los mismos valores para consumo programático (animaciones, SVG)

Ningún componente escribe un color o una medida a mano. Los componentes base están en `src/components/ui/`.

**Colores semánticos:** el manual pide proponerlos si no existen. Son cuatro, cálidos y con contraste AA sobre blanco: `#9F3A32` (error), `#3F6E52` (éxito), `#8A6A2F` (aviso), `#3F5D75` (info).

**Movimiento:** la nube que asciende dura 2 s y se apaga sola con `prefers-reduced-motion`. Las nubes de fondo derivan 8 px en 9-13 s. Nada rebota.

---

## Estructura

```
api/                     Funciones serverless. Aquí vive TODA la autorización.
  _lib/                  session · ratelimit · audit · supabase · http
  ideas.js               POST  crear idea (público, validado, limitado)
  keep-alive.js          GET   cron diario, protegido con CRON_SECRET
  admin/
    login.js             POST  compara el código, emite la cookie firmada
    session.js           GET   ¿la cookie es válida?
    logout.js            POST  borra la cookie
    ideas.js             GET   lista todas · PATCH cambia el estado

src/
  theme/ styles/         Tokens
  components/ui/         Botones, inputs, cards, badges, modal, estados
  components/            Sky · AudioRecorder · CloudLaunch · IdeaCloud
  pages/                 Home · NewIdea · Success · Admin(Login|Panel)

supabase/schema.sql      El búnker: RLS, limitador, auditoría, bucket
scripts/check-bundle.mjs Puerta de despliegue: ningún secreto en dist/
```

---

## Deuda conocida

**El código de acceso compartido no es autenticación.** Está mitigado —comparación en el servidor, *timing-safe*, 5 intentos por IP cada 15 min, cubo global contra ataques repartidos, cada intento auditado— pero sigue sin decir **quién** entró, y quien lo sepa lo sabe para siempre. Con cuatro dígitos son 10 000 combinaciones: en producción usa un código largo y aleatorio.

Cuando pasemos a cuentas por terminal, se sustituye `api/admin/login.js` por Supabase Auth y `guardAdmin()` pasa a verificar el JWT. El resto de la app no se entera: **ningún componente de React sabe hoy si eres admin o no**, se lo pregunta al servidor.

Detalle menor: si Supabase está caído, el login responde «Demasiados intentos» en vez del motivo real. Es deliberado —no damos pistas sobre el estado del backend— pero puede despistar durante la instalación.
