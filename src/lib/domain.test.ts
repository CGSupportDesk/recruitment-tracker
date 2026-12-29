import { describe, expect, it } from 'vitest';
import { csvEscape } from './domain';

describe('csvEscape', () => {
  it('neutralizes spreadsheet formula starters', () => {
    expect(csvEscape('=HYPERLINK("https://evil.example")')).toBe('"\'=HYPERLINK(""https://evil.example"")"');
    expect(csvEscape('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
  });

  it('preserves ordinary signed numeric values and CSV quoting', () => {
    expect(csvEscape(-42)).toBe('"-42"');
    expect(csvEscape('Jane, O"Brien')).toBe('"Jane, O""Brien"');
  });
});
