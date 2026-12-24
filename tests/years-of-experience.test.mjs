import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CAREER_START_YEAR,
  YEARS_OF_EXPERIENCE,
} from '../src/data/config.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const reviewsPath = path.join(srcDir, 'data', 'reviews.json');

const staleExperiencePatterns = [
  /20\+\s*years/i,
  /over 20 years/i,
  /25 years/i,
  /24 years/i,
  /23 years/i,
  /over 15 years/i,
];

function collectSourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(entryPath);
    return entry.isFile() ? [entryPath] : [];
  });
}

describe('YEARS_OF_EXPERIENCE', () => {
  it('calculates from CAREER_START_YEAR = 2001', () => {
    expect(CAREER_START_YEAR).toBe(2001);
    expect(YEARS_OF_EXPERIENCE).toBe(
      new Date().getFullYear() - CAREER_START_YEAR,
    );
    expect(YEARS_OF_EXPERIENCE).toBe(new Date().getFullYear() - 2001);
  });

  it('leaves no stale hardcoded experience-year strings in src outside reviews.json', () => {
    const files = collectSourceFiles(srcDir).filter(
      (filePath) => filePath !== reviewsPath,
    );
    const leftovers = [];

    files.forEach((filePath) => {
      const contents = fs.readFileSync(filePath, 'utf8');
      staleExperiencePatterns.forEach((pattern) => {
        if (pattern.test(contents)) {
          leftovers.push(`${path.relative(root, filePath)} matches ${pattern}`);
        }
      });
    });

    expect(leftovers).toEqual([]);
  });
});
