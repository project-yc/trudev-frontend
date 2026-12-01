import { describe, expect, it } from 'vitest';
import { splitSuggestions } from '../lib/suggestions';

describe('splitSuggestions', () => {
  it('lifts suggestions out of the text', () => {
    expect(splitSuggestions('Done.\n<suggestions>Invite them | Show scores</suggestions>')).toEqual({
      text: 'Done.',
      suggestions: ['Invite them', 'Show scores'],
    });
  });

  it('hides a tag that is still streaming in', () => {
    expect(splitSuggestions('Done.\n<sugg').text).toBe('Done.');
    expect(splitSuggestions('Done.\n<suggestions>Invite th').text).toBe('Done.');
    expect(splitSuggestions('Done.\n<suggestions>Invite th').suggestions).toEqual([]);
  });

  it('leaves ordinary angle brackets alone and caps at three', () => {
    expect(splitSuggestions('Scores < 50 need review').text).toBe('Scores < 50 need review');
    expect(splitSuggestions('<suggestions>a|b|c|d</suggestions>').suggestions).toEqual(['a', 'b', 'c']);
  });
});
