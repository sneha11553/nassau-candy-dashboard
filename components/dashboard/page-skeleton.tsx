import { Skeleton } from '@/components/ui/skeleton'

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading dashboard data</span>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="panel p-5">
            <div className="flex items-start justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
            <Skeleton className="mt-3.5 h-8 w-36" />
            <Skeleton className="mt-3 h-3.5 w-40" />
            <Skeleton className="mt-4 h-10 w-full" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="panel p-5 xl:col-span-6">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-2 h-3 w-64" />
          <Skeleton className="mt-5 h-[272px] w-full rounded-lg" />
        </div>
        <div className="panel p-5 xl:col-span-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-2 h-3 w-48" />
          <div className="mt-5 flex flex-col gap-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </div>
        <div className="panel p-5 xl:col-span-3">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-2 h-3 w-44" />
          <Skeleton className="mx-auto mt-5 size-[168px] rounded-full" />
          <div className="mt-5 flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-5 w-full" />
            ))}
          </div>
        </div>
      </div>

      <div className="panel p-5">
        <Skeleton className="h-4 w-32" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
