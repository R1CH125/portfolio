/** A small version of the parser behind 4pointO's grade import. */
export type GradeLine = { text: string; kind: "class" | "grade" | "ignored"; note: string };
export type FoundGrade = { code: string; grade: string };
/** One thing the reader made up its mind about: a line, or a class and the grade on the line below it. Kept when it has a grade. */
export type SortedLine = { text: string; code: string | null; grade: string | null; reason: string };

const course = /^\s*([A-Z]{2,6})\s?(\d{1,3}[A-Z]{0,2})\b/;
const notCourses = new Set([
  "TOTAL", "GRADE", "SCORE", "POINTS", "EXTRA", "FALL", "SPRING", "SUMMER", "WINTER", "WEEK", "DAY", "PAGE",
  "QUIZ", "LAB", "MODULE", "EXAM", "TEST", "FINAL", "HW", "ESSAY", "PAPER", "UNIT", "TASK", "PART", "TOPIC", "GROUP",
  "DUE", "ROOM", "ABOUT", "JAN", "FEB", "MAR", "MARCH", "APR", "APRIL", "MAY", "JUN", "JUNE", "JUL", "JULY", "AUG", "AUGUST", "SEP", "SEPT", "OCT", "NOV", "DEC",
]);
/** Leaves room for extra credit. Anything higher is a misread number. */
const HIGHEST = 150;
const gradeCell = /^(?:\d{1,3}(?:\.\d+)?\s*%(?:\s*\(?[A-DF][+-]?\)?)?|[A-DF][+-]?(?:\s*\(?\d{1,3}(?:\.\d+)?\s*%\)?)?|--)$/i;
const percentAtEnd = /\s+(\d{1,3}(?:\.\d+)?\s*%(?:\s*\(?[A-DF][+-]?\)?)?)\s*$/i;

const isGrade = (cell: string) => gradeCell.test(cell) && !(parseFloat(/[\d.]+(?=\s*%)/.exec(cell)?.[0] ?? "0") > HIGHEST);

function courseCode(name: string): string | null {
  const match = course.exec(name);
  return match && !notCourses.has(match[1]) ? `${match[1]} ${match[2]}` : null;
}

/** Splits a grade off the end of a line. A lone letter counts only in its own column, after a tab, or on its own line. */
function splitGrade(line: string): { name: string; grade: string | null } {
  const tab = line.lastIndexOf("\t");
  if (tab !== -1 && isGrade(line.slice(tab + 1).trim())) return { name: line.slice(0, tab), grade: line.slice(tab + 1).trim() };
  const percent = percentAtEnd.exec(line);
  return percent && isGrade(percent[1]) ? { name: line.slice(0, percent.index), grade: percent[1] } : { name: line, grade: null };
}

const spoken = (grade: string) => (grade === "--" ? "No grade yet" : grade);

const endsInLetter = /\s([A-DF][+-]?)\s*$/;
const endsInPercent = /(\d+(?:\.\d+)?)\s*%\s*$/;

function whyKept(grade: string): string {
  if (grade === "--") return "Names a class. The dashes mean no grade yet, so it doesn’t count.";
  return `Names a class, and ${grade} ${grade.includes("%") ? "is a clear grade" : "sits in its own column"}.`;
}

function whyNoGrade(row: string): string {
  const percent = endsInPercent.exec(row)?.[1];
  if (percent && Number(percent) > HIGHEST) return `Names a class, but ${percent}% is too high to be a grade. It’s probably misread.`;
  const letter = endsInLetter.exec(row)?.[1];
  if (letter) return `Names a class, but the ${letter} has no column of its own, so it could be part of the name.`;
  return "Names a class, but no clear grade follows it.";
}

function whyNotClass(row: string): string {
  if (isGrade(row.trim())) return "A grade with no class just above it.";
  const word = course.exec(row)?.[1];
  const percent = endsInPercent.exec(row)?.[1];
  return (word ? `“${word}” isn’t a class` : "Doesn’t start with a class name") + (percent ? `, so ${percent}% is ignored.` : ".");
}

/** `skipped` lists classes with no grade the parser could trust. They are left out rather than guessed. */
export function readGrades(text: string): { lines: GradeLine[]; found: FoundGrade[]; skipped: string[] } {
  const { lines, found, skipped } = parse(text);
  return { lines, found, skipped };
}

/** The same reading, as one decision per class or stray line, each with its reason. */
export const sortGrades = (text: string): SortedLine[] => parse(text).sorted;

function parse(text: string) {
  const rows = text.split(/\r?\n/).filter((line) => line.trim());
  const lines: GradeLine[] = [];
  const found: FoundGrade[] = [];
  const classes: string[] = [];
  const sorted: SortedLine[] = [];
  const repeat = (code: string) => `${code} is already in the list, so the first one stays.`;
  let waiting: string | null = null;
  for (const row of rows) {
    const { name, grade } = splitGrade(row);
    const code = courseCode(name);
    if (code) {
      classes.push(code);
      waiting = grade ? null : code;
      const repeated = found.some((item) => item.code === code);
      if (grade && !repeated) found.push({ code, grade: spoken(grade) });
      const reason = repeated ? repeat(code) : grade ? whyKept(grade) : whyNoGrade(row);
      sorted.push({ text: row, code, grade: grade && !repeated ? spoken(grade) : null, reason });
      lines.push({ text: row, kind: "class", note: grade ? "Class and grade" : "Class, no grade on this line" });
    } else if (waiting && isGrade(row.trim())) {
      const repeated = found.some((item) => item.code === waiting);
      const grade = spoken(row.trim());
      if (!repeated) found.push({ code: waiting, grade });
      const above = sorted[sorted.length - 1];
      sorted[sorted.length - 1] = {
        ...above, text: `${above.text}\n${row}`, grade: repeated ? null : grade,
        reason: repeated ? repeat(waiting) : row.trim() === "--" ? whyKept("--") : `Names a class, and the next line, ${grade}, is its grade.`,
      };
      lines.push({ text: row, kind: "grade", note: `Grade for ${waiting}` });
      waiting = null;
    } else {
      waiting = null;
      sorted.push({ text: row, code: null, grade: null, reason: whyNotClass(row) });
      lines.push({ text: row, kind: "ignored", note: "Not a class, so any number here is ignored" });
    }
  }
  const skipped = [...new Set(classes)].filter((code) => !found.some((item) => item.code === code));
  return { lines, found, skipped, sorted };
}

const looseCourse = /^\s*([A-Za-z]{2,})\s?(\d{1,3}[A-Z]{0,2})\b/;
const looseGrade = /(?:^|\s)(\d{1,3}(?:\.\d+)?\s*%|[A-DF][+-]?|--)\s*$/;

/** The wrong way, for comparison: any word and number is a class, and whatever ends the line is its grade. */
export function guessGrades(text: string): SortedLine[] {
  const rows = text.split(/\r?\n/).filter((line) => line.trim());
  const sorted: SortedLine[] = [];
  for (let i = 0; i < rows.length; i++) {
    const match = looseCourse.exec(rows[i]);
    if (!match) {
      sorted.push({ text: rows[i], code: null, grade: null, reason: "Nothing here looks like a class, even to a guesser." });
      continue;
    }
    const code = `${match[1].toUpperCase()} ${match[2]}`;
    const here = looseGrade.exec(rows[i])?.[1];
    const below = here ? undefined : gradeCell.exec(rows[i + 1]?.trim() ?? "")?.[0];
    const grade = here ?? below;
    if (below) i++;
    sorted.push({
      text: below ? `${rows[i - 1]}\n${rows[i]}` : rows[i], code, grade: grade ? spoken(grade) : null,
      reason: grade ? `Took ${code} as a class and ${grade} as its grade.` : `Took ${code} as a class, but found nothing to use as a grade.`,
    });
  }
  return sorted;
}

const LETTER_POINTS: Record<string, number> = {
  "A+": 4, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, "D-": 0.7,
};
const CUTOFFS: [percent: number, letter: string][] = [
  [93, "A"], [90, "A-"], [87, "B+"], [83, "B"], [80, "B-"], [77, "C+"], [73, "C"], [70, "C-"], [67, "D+"], [63, "D"], [60, "D-"],
];

/** Points on the 4.0 scale, or null when there is no grade yet. A letter beside a percentage wins. */
export function gradePoints(grade: string): number | null {
  const letter = /(?:^|[\s(%])([A-DF][+-]?)(?![A-Za-z])/i.exec(grade)?.[1].toUpperCase();
  if (letter) return LETTER_POINTS[letter] ?? 0;
  const percent = parseFloat(grade);
  if (Number.isNaN(percent)) return null;
  const reached = CUTOFFS.find(([least]) => percent >= least);
  return reached ? LETTER_POINTS[reached[1]] : 0;
}

/** Counts every class the same. Null when nothing has a grade. */
export function gpa(sorted: SortedLine[]): number | null {
  const points = sorted.flatMap((line) => (line.grade ? gradePoints(line.grade) ?? [] : []));
  return points.length ? points.reduce((sum, value) => sum + value, 0) / points.length : null;
}
