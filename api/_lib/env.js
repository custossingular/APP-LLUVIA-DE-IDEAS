/** Falla cerrado: si falta una variable, la petición muere. No hay modo degradado. */
export function requiredEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Falta la variable de entorno ${name}`)
  return value
}

export const isProduction = process.env.NODE_ENV === 'production'
