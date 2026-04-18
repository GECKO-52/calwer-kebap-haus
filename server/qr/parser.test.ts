import { describe, it, expect } from 'vitest';
import { parseQrParams } from './parser';

describe('parseQrParams', () => {
  it('returns empty context when no tracking params present', () => {
    expect(parseQrParams('https://calwer-kebaphaus.de/')).toEqual({
      src: null,
      camp: null,
      table: null,
      utm: {},
    });
  });

  it('extracts marketing source and campaign', () => {
    const out = parseQrParams(
      'https://calwer-kebaphaus.de/?src=flyer-nagold&camp=oktober24'
    );
    expect(out.src).toBe('flyer-nagold');
    expect(out.camp).toBe('oktober24');
    expect(out.table).toBeNull();
  });

  it('extracts table number when parameter t is a positive integer', () => {
    const out = parseQrParams('https://calwer-kebaphaus.de/?t=3');
    expect(out.table).toBe(3);
  });

  it('ignores invalid table values (negative, zero, non-numeric)', () => {
    expect(parseQrParams('https://calwer-kebaphaus.de/?t=0').table).toBeNull();
    expect(parseQrParams('https://calwer-kebaphaus.de/?t=-1').table).toBeNull();
    expect(parseQrParams('https://calwer-kebaphaus.de/?t=abc').table).toBeNull();
    expect(parseQrParams('https://calwer-kebaphaus.de/?t=3.5').table).toBeNull();
  });

  it('collects utm_* parameters separately from src/camp', () => {
    const out = parseQrParams(
      'https://calwer-kebaphaus.de/?utm_source=insta&utm_medium=story&utm_campaign=launch'
    );
    expect(out.utm).toEqual({
      source: 'insta',
      medium: 'story',
      campaign: 'launch',
    });
  });

  it('clamps overlong src/camp values to 64 chars to prevent DB bloat', () => {
    const long = 'a'.repeat(200);
    const out = parseQrParams(`https://calwer-kebaphaus.de/?src=${long}`);
    expect(out.src).toHaveLength(64);
  });

  it('handles relative paths (just the query string)', () => {
    expect(parseQrParams('/?src=karton').src).toBe('karton');
    expect(parseQrParams('?src=karton').src).toBe('karton');
  });

  it('decodes URL-encoded values', () => {
    const out = parseQrParams(
      'https://calwer-kebaphaus.de/?src=partner%20fitness&camp=herbst%2Baktion'
    );
    expect(out.src).toBe('partner fitness');
    expect(out.camp).toBe('herbst+aktion');
  });
});
