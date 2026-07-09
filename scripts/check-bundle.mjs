/**
 * Puerta de despliegue: verifica que ningún secreto ha cruzado al navegador.
 *
 * La única comprobación que vale es sobre el bundle compilado, no sobre el
 * código fuente. Se ejecuta automáticamente después de `vite build`.
 */
import fs from 'node:fs'
import path from 'node:path'

const DIST = path.resolve('dist')

const PATTERNS = [
  { name: 'Clave service_role de Supabase', re: /service_role|sb_secret_/ },
  { name: 'JWT de Supabase (anon o service)', re: /eyJhbGciOiJIUzI1NiIs/ },
  { name: 'Clave secreta de OpenAI/Stripe', re: /\bsk-[A-Za-z0-9_-]{20,}|\bsk_live_/ },
  { name: 'Clave de acceso de AWS', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Clave privada PEM', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'Secreto de sesión del admin', re: /ADMIN_SESSION_SECRET|ADMIN_CODE/ },
]

if (!fs.existsSync(DIST)) {
  console.error('✖ No existe dist/. Ejecuta `vite build` antes de auditar.')
  process.exit(1)
}

const findings = []

for (const file of walk(DIST)) {
  if (!/\.(js|css|html|map|json)$/.test(file)) continue
  const content = fs.readFileSync(file, 'utf8')
  for (const { name, re } of PATTERNS) {
    if (re.test(content)) findings.push({ file: path.relative(process.cwd(), file), name })
  }
}

if (findings.length > 0) {
  console.error('\n🔴 BRECHA CRÍTICA — hay secretos dentro del bundle público.\n')
  for (const f of findings) console.error(`   ${f.file}  →  ${f.name}`)
  console.error('\nEl build se detiene. Saca el secreto del cliente y ROTA la clave expuesta.\n')
  process.exit(1)
}

console.log('✅ Bundle limpio: ningún secreto cruzó al cliente.')

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(full)
    else yield full
  }
}
