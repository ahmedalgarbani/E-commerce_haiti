const LIMIT = 160;

/**
 * The lines a search engine prints under a title. It shows about 160 letters, so the sentences are
 * added in their order of worth and one that does not fit whole is left out.
 */
export function snippet(...sentences: (string | false | 0 | null | undefined)[]): string {
  const [first = '', ...rest] = sentences.flatMap((sentence) => (sentence || '').trim().replace(/\s+/g, ' ').replace(/[.،]$/, '') || []);
  return rest.reduce((text, sentence) => (text.length + sentence.length + 3 <= LIMIT ? `${text}. ${sentence}` : text), shorten(first));
}

/** Cut at a word, never in the middle of one. */
function shorten(sentence: string): string {
  return sentence.length <= LIMIT ? sentence : `${sentence.slice(0, LIMIT).replace(/\s+\S*$/, '')}…`;
}
