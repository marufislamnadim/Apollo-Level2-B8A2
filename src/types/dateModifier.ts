const modifiedDate = (input: unknown): string => {
  const bad = () =>
    Object.assign(new Error("Invalid date. Use YYYY-MM-DD or DD-MM-YYYY"), {
      statusCode: 400,
    });

  if (typeof input !== "string") throw bad();
  const value = input.trim();

  let year: string | undefined;
  let month: string | undefined;
  let day: string | undefined;

  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dmy = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);

  if (iso) {
    [, year, month, day] = iso;
  } else if (dmy) {
    [, day, month, year] = dmy;
  } else {
    throw bad();
  }

  // TypeScript-ke narrow kore dey: ekhon year, month, day shobi string
  if (!year || !month || !day) throw bad();

  // real calendar check (31-02-2026 ke reject korbe)
  const d = new Date(Date.UTC(+year, +month - 1, +day));
  if (
    d.getUTCFullYear() !== +year ||
    d.getUTCMonth() !== +month - 1 ||
    d.getUTCDate() !== +day
  ) {
    throw bad();
  }

  return `${year}-${month}-${day}`;
};

export default modifiedDate;