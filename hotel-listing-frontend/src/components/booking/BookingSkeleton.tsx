// Loading placeholder for the booking pages: the "Loading..." text stays,
// with grey card shapes under it so the page doesn't jump when the data arrives.
export default function BookingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite">
      <p className="pb-4 text-center text-neutral-500">Loading...</p>

      <div className="flex flex-col gap-4">
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white sm:flex-row"
          >
            <div className="h-44 bg-neutral-200 sm:h-auto sm:w-56 sm:shrink-0" />
            <div className="flex flex-1 flex-col gap-3 p-5">
              <div className="h-5 w-2/3 rounded bg-neutral-200" />
              <div className="h-4 w-1/3 rounded bg-neutral-200" />
              <div className="h-4 w-1/2 rounded bg-neutral-200" />
              <div className="mt-2 h-8 w-24 rounded-full bg-neutral-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
