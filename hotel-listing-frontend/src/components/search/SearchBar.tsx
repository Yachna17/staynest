import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { getHotels } from "../../api/hotels";

type Panel = "where" | "when" | "who" | null;

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`); // T00:00:00 = local midnight, avoids UTC shifts
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export default function SearchBar() {
  const [params, setParams] = useSearchParams();
  const [where, setWhere] = useState(params.get("q") ?? "");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(0);
  const [open, setOpen] = useState<Panel>(null); // which dropdown is open
  const formRef = useRef<HTMLFormElement>(null);

  // reuse the cached hotel list to suggest cities
  const { data: hotels } = useQuery({
    queryKey: ["hotels", ""],
    queryFn: () => getHotels(),
  });
  const cities = useMemo(() => {
    const all = [...new Set((hotels ?? []).map((h) => h.city))];
    return all.filter((c) => c.toLowerCase().includes(where.toLowerCase()));
  }, [hotels, where]);

  // close any open panel when clicking outside the bar
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!formRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const today = toISO(new Date());
  const minCheckOut = checkIn ? addDays(checkIn, 1) : "";
  const onCheckIn = (value: string) => {
    if (value && value < today) return; // ignore past dates
    setCheckIn(value);
    if (!value || (checkOut && checkOut <= value)) setCheckOut(""); // keep range valid
  };

  const onCheckOut = (value: string) => {
    if (value && (!checkIn || value < minCheckOut)) return; // needs a valid check-in first
    setCheckOut(value);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (where.trim()) next.set("q", where.trim());
    setParams(next);
    setOpen(null);
    document.getElementById("hotels")?.scrollIntoView({ behavior: "smooth" });
  };

  const segment =
    "flex-1 cursor-pointer rounded-full px-6 py-3 text-left hover:bg-neutral-100";

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="relative mx-auto flex w-full max-w-3xl flex-col rounded-3xl border border-neutral-200 bg-white p-2 shadow-lg md:flex-row md:items-center md:rounded-full"
    >
      {/* WHERE */}
      <div className={`${segment} relative`} onClick={() => setOpen("where")}>
        <label className="block text-xs font-semibold">Where</label>

        <input
          value={where}
          onChange={(e) => setWhere(e.target.value)}
          placeholder="Search destinations"
          className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-500"
        />
        {open === "where" && cities.length > 0 && (
          <ul className="absolute left-0 top-full z-30 mt-3 max-h-72 w-72 overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-3 shadow-xl">
            {cities.map((city) => (
              <li key={city}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setWhere(city);
                    setOpen("when"); // Airbnb jumps to the next segment
                  }}
                  className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-neutral-100"
                >
                  {city}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="hidden h-8 w-px bg-neutral-200 md:block" />

      {/* WHEN */}
      <div className={`${segment} relative`} onClick={() => setOpen("when")}>
        <span className="block text-xs font-semibold">When</span>
        <span className="block truncate text-sm text-neutral-500">
          {checkIn && checkOut
            ? `${checkIn} → ${checkOut}`
            : checkIn
              ? `${checkIn} → Add checkout`
              : "Add dates"}
        </span>

        {open === "when" && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-0 top-full z-30 mt-3 flex w-72 flex-col gap-3 rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl"
          >
            <label className="text-xs font-semibold">
              Check in
              <input
                type="date"
                value={checkIn}
                min={today}
                onChange={(e) => onCheckIn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
              />
            </label>

            <label className="text-xs font-semibold">
              Check out
              <input
                type="date"
                value={checkOut}
                min={minCheckOut}
                disabled={!checkIn}
                onChange={(e) => onCheckOut(e.target.value)}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
              />
            </label>

            {!checkIn && (
              <p className="text-xs text-neutral-500">
                Pick a check-in date first.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="hidden h-8 w-px bg-neutral-200 md:block" />

      {/* WHO */}
      <div className={`${segment} relative`} onClick={() => setOpen("who")}>
        <span className="block text-xs font-semibold">Who</span>
        <span className="block text-sm text-neutral-500">
          {guests > 1 ? `${guests} guests` : "Add guests"}
        </span>
        {open === "who" && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-full z-30 mt-3 flex w-72 items-center justify-between rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl"
          >
            <span className="text-sm font-medium">Guests</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={guests <= 1}
                onClick={() => setGuests((g) => g - 1)}
                className="h-8 w-8 rounded-full border border-neutral-400 disabled:cursor-not-allowed disabled:opacity-30"
              >
                −
              </button>
              <span className="w-4 text-center text-sm">{guests}</span>
              <button
                type="button"
                onClick={() => setGuests((g) => g + 1)}
                className="h-8 w-8 rounded-full border border-neutral-400"
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SEARCH BUTTON */}
      <button
        type="submit"
        aria-label="Search"
        className="m-1 flex h-12 shrink-0 items-center justify-center rounded-full bg-rose-600 px-5 text-white transition hover:bg-rose-700 md:w-12 md:px-0"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      </button>
    </form>
  );
}
