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
