// Date helpers shared by the booking form and both booking cards.

// "2026-11-02" -> "2 Nov"
export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

// number of nights between two dates (never below 0)
export const getNights = (checkIn: string, checkOut: string) =>
  Math.max(
    0,
    Math.round(
      (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86_400_000,
    ),
  );

// Date -> "YYYY-MM-DD" in the local time zone
export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// "2026-11-12" + 1 -> "2026-11-13"
export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`); // local midnight, avoids UTC shifts
  d.setDate(d.getDate() + n);
  return toISO(d);
};

// Shortens a stay to the least text that is still clear:
//   same month  -> "16 – 19 Nov 2026"
//   same year   -> "28 Nov – 2 Dec 2026"
//   other years -> "28 Dec 2026 – 2 Jan 2027"
export const formatRange = (checkIn: string, checkOut: string) => {
  const start = new Date(`${checkIn}T00:00:00`); // local midnight, avoids UTC shifts
  const end = new Date(`${checkOut}T00:00:00`);

  const day = (d: Date) => d.getDate();
  const month = (d: Date) => d.toLocaleDateString("en-GB", { month: "short" });
  const year = (d: Date) => d.getFullYear();

  if (year(start) !== year(end)) {
    return `${day(start)} ${month(start)} ${year(start)} – ${day(end)} ${month(end)} ${year(end)}`;
  }
  if (month(start) !== month(end)) {
    return `${day(start)} ${month(start)} – ${day(end)} ${month(end)} ${year(end)}`;
  }
  return `${day(start)} – ${day(end)} ${month(end)} ${year(end)}`;
};
