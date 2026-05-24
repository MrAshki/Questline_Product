const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

type ParsedJalaliDate = {
  jy: number;
  jm: number;
  jd: number;
};

export type PersianDateParseResult =
  | {
      ok: true;
      date: Date;
      normalized: string;
    }
  | {
      ok: false;
      error: "INVALID_DATE" | "INVALID_TIME";
      normalized: string;
    };

export function parsePersianDateTime(
  dateInput: string,
  timeInput: string
): PersianDateParseResult {
  const normalizedDate = normalizePersianDateInput(dateInput);
  const parsedDate = parseJalaliDate(normalizedDate);

  if (!parsedDate || !isValidJalaliDate(parsedDate)) {
    return {
      ok: false,
      error: "INVALID_DATE",
      normalized: normalizedDate
    };
  }

  const parsedTime = parseTime(timeInput);

  if (!parsedTime) {
    return {
      ok: false,
      error: "INVALID_TIME",
      normalized: normalizedDate
    };
  }

  const gregorian = jalaliToGregorian(
    parsedDate.jy,
    parsedDate.jm,
    parsedDate.jd
  );
  const date = new Date(
    gregorian.gy,
    gregorian.gm - 1,
    gregorian.gd,
    parsedTime.hour,
    parsedTime.minute,
    0,
    0
  );

  if (
    date.getFullYear() !== gregorian.gy ||
    date.getMonth() !== gregorian.gm - 1 ||
    date.getDate() !== gregorian.gd
  ) {
    return {
      ok: false,
      error: "INVALID_DATE",
      normalized: normalizedDate
    };
  }

  return {
    ok: true,
    date,
    normalized: normalizedDate
  };
}

export function normalizePersianDateInput(value: string): string {
  return value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String(persianDigits.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(arabicDigits.indexOf(digit)))
    .replace(/[.\-\s]+/g, "/")
    .replace(/\/+/g, "/");
}

function parseJalaliDate(value: string): ParsedJalaliDate | null {
  const parts = value.split("/").map((part) => Number(part));

  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    return null;
  }

  const [first, second, third] = parts;

  if (first >= 1200) {
    return {
      jy: first,
      jm: second,
      jd: third
    };
  }

  if (third >= 1200) {
    return {
      jy: third,
      jm: second,
      jd: first
    };
  }

  return null;
}

function parseTime(value: string) {
  const match = value.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/);

  if (!match) {
    return null;
  }

  return {
    hour: Number(match[1]),
    minute: Number(match[2])
  };
}

function isValidJalaliDate(date: ParsedJalaliDate): boolean {
  if (date.jy < 1200 || date.jy > 1600 || date.jm < 1 || date.jm > 12) {
    return false;
  }

  let monthLength = 29;

  if (date.jm <= 6) {
    monthLength = 31;
  } else if (date.jm <= 11 || isJalaliLeapYear(date.jy)) {
    monthLength = 30;
  }

  return date.jd >= 1 && date.jd <= monthLength;
}

function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function getJalaliMonthLength(year: number, month: number) {
  if (month <= 6) {
    return 31;
  }

  if (month <= 11) {
    return 30;
  }

  return isJalaliLeapYear(year) ? 30 : 29;
}

function jalaliToGregorian(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  const gy = jy + 621;
  const march = r.march;
  const jdn =
    gregorianToJulianDay(gy, 3, march) +
    (jm - 1) * 31 -
    Math.trunc(jm / 7) * (jm - 7) +
    jd -
    1;

  return julianDayToGregorian(jdn);
}

function gregorianToJulianDay(gy: number, gm: number, gd: number) {
  const d =
    Math.trunc(((gy + Math.trunc((gm - 8) / 6) + 100100) * 1461) / 4) +
    Math.trunc((153 * ((gm + 9) % 12) + 2) / 5) +
    gd -
    34840408;

  return (
    d -
    Math.trunc(
      (Math.trunc((gy + 100100 + Math.trunc((gm - 8) / 6)) / 100) * 3) / 4
    ) +
    752
  );
}

function julianDayToGregorian(jdn: number) {
  let j = 4 * jdn + 139361631;
  j =
    j +
    Math.trunc((Math.trunc((4 * jdn + 183187720) / 146097) * 3) / 4) * 4 -
    3908;
  const i = Math.trunc((j % 1461) / 4) * 5 + 308;
  const gd = Math.trunc((i % 153) / 5) + 1;
  const gm = (Math.trunc(i / 153) % 12) + 1;
  const gy = Math.trunc(j / 1461) - 100100 + Math.trunc((8 - gm) / 6);

  return { gy, gm, gd };
}

function jalCal(jy: number) {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178
  ];
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jm = 0;
  let jump = 0;

  for (let i = 1; i < breaks.length; i += 1) {
    jm = breaks[i];
    jump = jm - jp;

    if (jy < jm) {
      break;
    }

    leapJ = leapJ + Math.trunc(jump / 33) * 8 + Math.trunc((jump % 33) / 4);
    jp = jm;
  }

  let n = jy - jp;
  leapJ = leapJ + Math.trunc(n / 33) * 8 + Math.trunc((n % 33 + 3) / 4);

  if (jump % 33 === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG =
    Math.trunc(gy / 4) - Math.trunc(((Math.trunc(gy / 100) + 1) * 3) / 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + Math.trunc((jump + 4) / 33) * 33;
  }

  let leap = ((n + 1) % 33 - 1) % 4;

  if (leap === -1) {
    leap = 4;
  }

  return { leap, gy, march };
}

export function runPersianDateInlineChecks() {
  const examples = [
    { input: "۱۴۰۳/۱۲/۱۰", expectedIsoDate: "2025-02-28" },
    { input: "1403/12/10", expectedIsoDate: "2025-02-28" },
    { input: "۱۴۰۳-۱۲-۱۰", expectedIsoDate: "2025-02-28" },
    { input: "10/12/1403", expectedIsoDate: "2025-02-28" }
  ];

  return examples.map((example) => {
    const result = parsePersianDateTime(example.input, "09:30");
    const isoDate = result.ok ? result.date.toISOString().slice(0, 10) : null;

    return {
      input: example.input,
      ok: result.ok,
      expectedIsoDate: example.expectedIsoDate,
      isoDate,
      passed: isoDate === example.expectedIsoDate
    };
  });
}
