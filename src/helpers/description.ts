import axios from 'axios';

const wordsUrl = import.meta.env.PUBLIC_DESCRIPTION_WORDS_URL as string;
const maxLength = Number(import.meta.env.PUBLIC_MAX_DESCRIPTION_LENGTH ?? 0);
const minScore = Number(import.meta.env.PUBLIC_DESCRIPTION_HINT_THRESHOLD ?? 0);

/** Lowercase without accents */
const normalize = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

let wordTypes: Promise<Map<string, string>> | undefined;

/** Word to type: blocked, generic or sequence. Empty if it can't be loaded */
export const getWordTypes = () =>
  (wordTypes ??= (
    wordsUrl ? axios.get<string>(wordsUrl, { timeout: 5000 }) : Promise.reject()
  )
    .then(({ data }) => normalize(data).split('\n'))
    .catch(() => [])
    .then(
      (lines) =>
        new Map(lines.map((it) => it.trim().split(' ') as [string, string])),
    ));

const isTooLong = (text: string) =>
  maxLength > 0 && text.trim().length > maxLength;

/** An error prevents the submit, a hint asks for a better description */
export async function checkDescription(
  description: string,
): Promise<{ error?: string; hint?: string }> {
  const text = description.trim();
  // Fewer digits can be an IMEI or a build number
  if (/^[\da-f]{64,}$/i.test(text.replace(/0x|[\s,;:-]/gi, ''))) {
    return { error: 'This looks like a log, paste it in the box below' };
  }
  if (isTooLong(text)) {
    return {
      error: `The description is too long, the limit is ${maxLength} characters`,
    };
  }

  const types = await getWordTypes();
  const typeOf = (word: string) =>
    variants(word)
      .map((it) => types.get(it))
      .find((it) => it);
  const words = [...new Set(normalize(text).match(/[\p{L}\p{N}]+/gu))];
  if (words.some((it) => typeOf(it) === 'blocked')) {
    return { error: "This description isn't allowed" };
  }

  const sequences = [...types.keys()].filter((it) => typeOf(it) === 'sequence');
  const score = words
    .filter((it) => typeOf(it) !== 'generic')
    .filter((it) => it.length < 3 || !sequences.some((seq) => seq.includes(it)))
    .reduce((sum, it) => sum + scoreWord(it), 0);
  return score < minScore
    ? {
        hint: 'Can you describe the log better? E.g. device model, firmware version, carrier',
      }
    : {};
}

const letters: Record<string, string> = {
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  7: 't',
};

/** The word also without the final number, and with letters for the numbers */
function variants(word: string) {
  // Not nr78, it would be nr
  const words = [word, word.replace(/(?<=..\p{L})\d+$/u, '')];
  // Not short words, or without a letter after a number: A5s and A55 are models
  const swapped = words
    .filter((it) => it.length > 4 && /\d\p{L}/u.test(it))
    .map((it) => it.replace(/\d/g, (digit) => letters[digit] ?? digit));
  return [...words, ...swapped];
}

/** A model or two words usually get 3 or more, e.g. "S23" or "Pixel 8" */
function scoreWord(word: string) {
  if (/^\p{N}+$/u.test(word)) return 1;
  if (/\p{N}/u.test(word)) return 3;
  // Repeated, e.g. aaaa or asdasdas
  if (/^(.{1,3})(.{0,2})(?:\1\2)+\1?$/u.test(word)) return 0;
  // Chinese and Japanese have no spaces between the words
  if (/[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u.test(word)) return word.length;
  return Math.min(word.length - 1, 2);
}

/** Empty the stored descriptions that the form would reject */
export const hideRejectedDescriptions = (items: { description?: string }[]) =>
  Promise.all(
    items.map(async (it) => {
      if (!it.description) return;
      // The length first, the other checks are slow on long texts
      if (
        isTooLong(it.description) ||
        (await checkDescription(it.description)).error
      ) {
        it.description = '';
      }
    }),
  );
