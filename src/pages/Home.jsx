import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'
import Sky, { CloudShape } from '../components/Sky.jsx'
import { Wordmark } from '../components/ui/Header.jsx'
import { CloudUploadIcon } from '../components/ui/icons.jsx'

/** Bienvenida (§19.1): bloque visual protagonista, título editorial, una sola acción. */
export default function Home() {
  const navigate = useNavigate()

  return (
    <>
      <Sky />

      <main className="mx-auto flex min-h-dvh max-w-form flex-col justify-between px-md py-xl">
        <div className="flex flex-1 flex-col items-center justify-center gap-xl text-center">
          <div className="relative flex w-full max-w-[280px] items-end justify-center" aria-hidden="true">
            <CloudShape className="w-[45%] translate-y-[14%] animate-drift opacity-70" />
            <CloudShape className="w-[62%] -translate-x-[12%] animate-drift" />
            <CloudShape className="w-[40%] -translate-x-[26%] translate-y-[8%] animate-drift opacity-70" />
          </div>

          <div className="flex flex-col gap-sm">
            <h1 className="text-display font-semibold text-ink-strong">Aquí empiezan las buenas ideas</h1>
            <p className="text-body italic text-ink-muted">
              Lo que se te ocurre un martes puede cambiar Bonho.
            </p>
          </div>

          <p className="max-w-[420px] text-body text-ink">
            Cuéntanos tu idea en un par de líneas o grábala en voz alta. Nosotros la subimos a la nube de ideas,
            donde el equipo la lee.
          </p>
        </div>

        <div className="flex flex-col items-center gap-md pt-xl">
          <Button fullWidth icon={<CloudUploadIcon />} onClick={() => navigate('/nueva')} className="max-w-[360px]">
            Compartir una idea
          </Button>

          <Link
            to="/admin"
            className="rounded-sm px-sm py-xs text-label font-semibold text-brand transition-colors hover:bg-brand-a08"
          >
            Entrar como administrador
          </Link>

          <div className="pt-md">
            <Wordmark />
          </div>
        </div>
      </main>
    </>
  )
}
