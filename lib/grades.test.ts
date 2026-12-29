import assert from "node:assert/strict";
import { test } from "node:test";
import { gpa, gradePoints, guessGrades, readGrades, sortGrades } from "./grades.ts";

test("reads the website's table, including a class with no grade yet", () => {
  assert.deepEqual(readGrades("CS 146 Data Structures\t91.4%\nMATH 129A Linear Algebra\tB+\nPHIL 134 Ethics\t--").found, [
    { code: "CS 146", grade: "91.4%" }, { code: "MATH 129A", grade: "B+" }, { code: "PHIL 134", grade: "No grade yet" },
  ]);
});

test("reads the phone app, where the grade sits on the next line", () => {
  const { found, lines } = readGrades("CS 146 Data Structures\n91.4%\nSTAT 95 Statistics\nA-");
  assert.deepEqual(found, [{ code: "CS 146", grade: "91.4%" }, { code: "STAT 95", grade: "A-" }]);
  assert.equal(lines[1].kind, "grade");
});

test("does not mistake a total for a class", () => {
  const { found, lines } = readGrades("Total 93.2%");
  assert.deepEqual(found, []);
  assert.equal(lines[0].kind, "ignored");
});

test("does not mistake the end of a title for a grade", () => {
  assert.deepEqual(readGrades("PHYS 50 Physics A").found, []);
});

test("a stray grade after an ignored line belongs to nobody, and a repeated class counts once", () => {
  assert.deepEqual(readGrades("CS 146 Data Structures\nAnnouncements\n88%").found, []);
  assert.deepEqual(readGrades("CS 146\t90%\nCS 146\t70%").found, [{ code: "CS 146", grade: "90%" }]);
});

test("handles nothing at all", () => {
  assert.deepEqual(readGrades("\n  \n"), { lines: [], found: [], skipped: [] });
});

test("text read from a picture has no columns, so a lone letter is skipped, not guessed", () => {
  const { found, skipped } = readGrades("CS 146 Data Structures 91.4%\nMATH 129A Linear Algebra B+\nPHYS 50 Physics A 88%");
  assert.deepEqual(found, [{ code: "CS 146", grade: "91.4%" }, { code: "PHYS 50", grade: "88%" }]);
  assert.deepEqual(skipped, ["MATH 129A"]);
});

test("coursework with a number in its name is not a class", () => {
  for (const line of ["Quiz 1 80%", "Lab 3 100%", "Module 4 88%", "HW 2\t95%", "Exam 1 74%"]) {
    assert.deepEqual(readGrades(line).found, [], line);
  }
  assert.deepEqual(readGrades("CS 146 Data Structures\nQuiz 1\n80%").found, []);
});

test("a percentage no class could have is not a grade, but extra credit is", () => {
  const { found, skipped } = readGrades("CS 146 Data Structures 914%\nMATH 129A\t999%\nPHYS 50 Physics A\n500%\nSTAT 95 Statistics 104.5%");
  assert.deepEqual(found, [{ code: "STAT 95", grade: "104.5%" }]);
  assert.deepEqual(skipped, ["CS 146", "MATH 129A", "PHYS 50"]);
});

test("dates, rooms and ordinary words are not classes", () => {
  for (const line of ["Due 12/05 91%", "DUE 12 91%", "Oct 12\n88%", "About 12 students 90%", "Room 101", "ROOM 101 75%"]) {
    const { found, skipped } = readGrades(line);
    assert.deepEqual([found, skipped], [[], []], line);
  }
});

const reasons = (text: string) => sortGrades(text).map((line) => line.reason);
const PAGE = "CS 146 Data Structures 91.4%\nPHYS 50 Physics A\nMATH 129A Linear Algebra\tB+\nTotal 93.2%";

test("gives the reason for each line it keeps", () => {
  assert.deepEqual(reasons("CS 146 Data Structures 91.4%\nMATH 129A Linear Algebra\tB+\nSTAT 95 Statistics\nA-\nPHIL 134 Ethics\t--"), [
    "Names a class, and 91.4% is a clear grade.",
    "Names a class, and B+ sits in its own column.",
    "Names a class, and the next line, A-, is its grade.",
    "Names a class. The dashes mean no grade yet, so it doesn’t count.",
  ]);
});

test("gives the reason for each line it leaves out", () => {
  assert.deepEqual(reasons("Total 93.2%\nTOTAL 93 93%\nPHYS 50 Physics A\nCS 146 914%\nCS 149 Operating Systems\nFall 2026\n88%"), [
    "Doesn’t start with a class name, so 93.2% is ignored.",
    "“TOTAL” isn’t a class, so 93% is ignored.",
    "Names a class, but the A has no column of its own, so it could be part of the name.",
    "Names a class, but 914% is too high to be a grade. It’s probably misread.",
    "Names a class, but no clear grade follows it.",
    "Doesn’t start with a class name.",
    "A grade with no class just above it.",
  ]);
  assert.equal(sortGrades("CS 146\t90%\nCS 146\n70%")[1].reason, "CS 146 is already in the list, so the first one stays.");
});

test("what is sorted as kept is exactly what readGrades finds", () => {
  for (const text of [PAGE, "CS 146\t90%\nCS 146\t70%", "CS 146 Data Structures\n91.4%\nPHYS 50 Physics A\n72%\nTotal 81.7%", "PHIL 134 Ethics\t--", ""]) {
    const kept = sortGrades(text).flatMap(({ code, grade }) => (code && grade ? [{ code, grade }] : []));
    assert.deepEqual(kept, readGrades(text).found);
  }
});

test("guessing saves the total as a class and the end of a title as a grade", () => {
  assert.deepEqual(guessGrades(PAGE).map(({ code, grade }) => [code, grade]), [["CS 146", "91.4%"], ["PHYS 50", "A"], ["MATH 129A", "B+"], ["TOTAL 93", "93.2%"]]);
  assert.equal(gpa(sortGrades(PAGE))?.toFixed(2), "3.50");
  assert.equal(gpa(guessGrades(PAGE))?.toFixed(2), "3.75");
});

test("turns grades into points", () => {
  assert.deepEqual(["93%", "92.9%", "59%", "B+", "88% (A-)", "A (91%)", "F", "No grade yet"].map(gradePoints), [4, 3.7, 0, 3.3, 3.7, 4, 0, null]);
  assert.equal(gpa(sortGrades("PHIL 134 Ethics\t--")), null);
});
