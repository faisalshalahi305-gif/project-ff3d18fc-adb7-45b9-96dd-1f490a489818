import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateBatch, generateQuestion, validateQuestion } from '@/lib/generator';
import { ruleSchema } from '@/lib/model';
import { questionNumberRanges } from '@/lib/question-number-ranges';

const records = JSON.parse(readFileSync(resolve(process.cwd(), '.lovable/imports/chapter-one/validated-rules.json'), 'utf8')) as unknown[];
const rules = records.map(record => ruleSchema.parse(record));
function sourceRule(number: number) {
  const rule = rules.find(item => item.number === number);
  if (!rule) throw new Error(`Missing source rule ${number}`);
  return rule;
}
afterEach(() => vi.restoreAllMocks());

describe('Book-scale operands and results', () => {
  // Independent expectations from the reviewed examples, not from the range table.
  it.each([
    [19, 2, 4], [20, 2, 4], [21, 2, 4], // Four-digit book examples, never twelve digits.
    [12, 4, 16], [22, 240, 600], [26, 78, 253],
    [28, 3025, 36100], // Book example ends at 19; no million-sized squares.
    [33, 38, 270], // Small cube like (2^3 + 5) × 7 − 4.
    [118, 4, 625], [119, 16, 729], [121, 36, 1728],
    [122, 16, 4096], [135, 20, 6642], [137, 4, 81],
    [138, -243, -8], [148, 2, 4], [152, 4, 729],
    [169, 12, 100], [180, 25, 35],
  ])('rule %i stays within its reviewed result scale', (number, minimum, maximum) => {
    const rule = sourceRule(number);
    for (const random of [0, 0.5, 0.999999]) {
      vi.spyOn(Math, 'random').mockReturnValue(random);
      const question = generateQuestion(rule);
      // Rules about digit counts return the actual number, not the digit count.
      const value = number >= 19 && number <= 21
        ? Number(question.text.match(/من (\d+) أرقام/)?.[1]) : question.answer;
      expect(value).toBeGreaterThanOrEqual(minimum);
      expect(value).toBeLessThanOrEqual(maximum);
      expect(validateQuestion(question)).toBe(true);
      vi.restoreAllMocks();
    }
  });

  it.each([
    [34, 20, 99], [36, 3000, 6099], [38, 1500, 2209],
    [40, 100, 299], [41, 60000, 79999], [45, 200, 609],
    [51, 706, 999], [52, 1500, 2204],
  ])('rule %i preserves the appropriate place-value scale from the book', (number, minimum, maximum) => {
    for (const random of [0, 0.5, 0.999999]) {
      vi.spyOn(Math, 'random').mockReturnValue(random);
      const question = generateQuestion(sourceRule(number));
      const operand = Number(question.text.match(/(?:العدد|قسمة) (\d+)/)?.[1]);
      expect(operand).toBeGreaterThanOrEqual(minimum);
      expect(operand).toBeLessThanOrEqual(maximum);
      vi.restoreAllMocks();
    }
  });

  it('keeps smart grouping complements of 100 and 200', () => {
    const question = generateQuestion(sourceRule(8));
    const operands = question.text.match(/\d+/g)?.map(Number) ?? [];
    expect(operands).toHaveLength(6);
    expect((operands[0] ?? 0) + (operands[3] ?? 0)).toBe(100);
    expect((operands[1] ?? 0) + (operands[4] ?? 0)).toBe(100);
    expect((operands[2] ?? 0) + (operands[5] ?? 0)).toBe(200);
    expect(question.answer).toBe(400);
  });

  it('keeps difference-of-squares operands near 98 and 102 rather than forcing single digits', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const question = generateQuestion(sourceRule(161));
    expect(question.expression).toBe('(95+4)^2-95^2');
    expect(question.answer).toBe(776);
  });

  it('does not mutate source templates or documented book examples', () => {
    const rule = sourceRule(28);
    const before = JSON.stringify(rule);
    generateQuestion(rule);
    expect(JSON.stringify(rule)).toBe(before);
    expect(rule.template?.variables['n']?.max).toBe(50);
    expect(questionNumberRanges(rule)['n']?.max).toBe(19);
  });

  it('does not inflate digit counts to satisfy an exhausted question pool', () => {
    const rule = sourceRule(19);
    let index = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => [0, 0.5, 0.999999][index++ % 3] ?? 0);
    expect(() => generateBatch([rule], { [rule.id]: 4 })).toThrow('قلل العدد');
  });
});

describe('All 187 reviewed templates', () => {
  it.each(rules)('rule $number has valid calibrated questions and two different questions', rule => {
    let seed = rule.number;
    vi.spyOn(Math, 'random').mockImplementation(() => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    const ranges = questionNumberRanges(rule);
    expect(Object.keys(ranges)).toEqual(Object.keys(rule.template?.variables ?? {}));
    for (let index = 0; index < 20; index++) {
      expect(validateQuestion(generateQuestion(rule))).toBe(true);
    }
    const questions = generateBatch([rule], { [rule.id]: 2 });
    expect(questions).toHaveLength(2);
    expect(new Set(questions.map(question => question.text)).size).toBe(2);
  });
});