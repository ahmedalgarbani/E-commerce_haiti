import { describe, expect, it } from 'vitest';
import { addTo, glassOf, MOST_INGREDIENTS, splitNames } from './ingredients';

describe('ingredients', () => {
  it('splits a typed list the way people write it', () => {
    expect(splitNames('رز، بصل وثوم')).toEqual(['رز', 'بصل', 'ثوم']);
    expect(splitNames('لحم بلدي,  طماطم\nفلفل أسود')).toEqual(['لحم بلدي', 'طماطم', 'فلفل أسود']);
  });

  it('does not cut words that merely begin with the letter و', () => {
    expect(splitNames('ورد')).toEqual(['ورد']);
    expect(splitNames('ورق عنب')).toEqual(['ورق عنب']);
  });

  it('keeps one of each, up to the limit', () => {
    expect(addTo(['رز'], 'رز، بصل')).toEqual(['رز', 'بصل']);
    expect(addTo([], Array.from({ length: 40 }, (_, i) => `صنف${i}`).join('،'))).toHaveLength(MOST_INGREDIENTS);
  });

  it('gives an unknown ingredient a steady colour', () => {
    expect(glassOf('دجاج')).toBe('primary');
    expect(glassOf('قرع')).toBe(glassOf('قرع'));
  });
});
