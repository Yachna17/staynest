import { useEffect, useState } from "react";
import placeholder from "../../assets/hotel.jpg";
import { LayoutGrid, X } from "lucide-react";

interface HotelImageGridProps {
  images: string[];
  name: string;
}

// 1 big image on the left + 4 small images (2x2) on the right, like Airbnb.
// "Show all photos" opens a full-screen, scrollable view of every image.
export default function HotelImageGrid({ images, name }: HotelImageGridProps) {
  const [open, setOpen] = useState(false);

  // the real images only: used by the full-screen view, so nothing repeats there
  const list = images?.length ? images : [placeholder];

  // the grid always needs exactly 5 slots; if the hotel has fewer images, they repeat
  const shown = Array.from({ length: 5 }, (_, i) => list[i % list.length]);

  // while the viewer is open: lock the page scroll behind it, and close on Escape
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="grid h-64 grid-cols-1 gap-2 overflow-hidden rounded-2xl sm:h-[420px] sm:grid-cols-4 sm:grid-rows-2">
        {shown.map((src, i) => (
          <div
            key={i}
            className={
              i === 0
                ? "relative sm:col-span-2 sm:row-span-2"
                : "relative hidden sm:block"
            }
          >
            <img
              src={src}
              alt={`${name} ${i + 1}`}
              className="h-full w-full object-cover transition hover:brightness-90"
            />

            {/* button sits on the last small image only */}
            {i === 4 && (
              <button
                onClick={() => setOpen(true)}
                className="absolute bottom-4 right-4 flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-medium shadow-md transition hover:bg-neutral-100"
              >
                <LayoutGrid className="h-4 w-4" />
                Show all photos
              </button>
            )}
          </div>
        ))}
      </div>

      {/* full-screen viewer */}
      {open && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-16">
            {list.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={`${name} ${i + 1}`}
                className="w-full rounded-xl"
              />
            ))}
          </div>

          <button
            onClick={() => setOpen(false)}
            aria-label="Close photos"
            className="fixed right-4 top-4 z-10 rounded-full bg-white p-2 shadow-md transition hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </>
  );
}
