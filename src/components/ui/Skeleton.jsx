/** Skeleton suave (§10.10). Sustituye al contenido, no lo tapa con un spinner. */
export default function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-sm bg-canvas ${className}`} />
}

export function IdeaCardSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-white p-md tablet:p-lg">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-sm h-5 w-3/4" />
      <Skeleton className="mt-xs h-4 w-full" />
      <Skeleton className="mt-xxs h-4 w-2/3" />
    </div>
  )
}
