import axios from 'axios';

const wordsUrl = import.meta.env.PUBLIC_DESCRIPTION_WORDS_URL as string;
const maxLength = Number(import.meta.env.PUBLIC_MAX_DESCRIPTION_LENGTH ?? 0);

/** Lowercase without accents */
const normalize = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

let wordTypes: Promise<Map<string, string>> | undefined;

/** Word to type, e.g. blocked. Empty if it can't be loaded */
const getWordTypes = () =>
  (wordTypes ??= (
    wordsUrl ? axios.get<string>(wordsUrl, { timeout: 5000 }) : Promise.reject()
  )
    .then(({ data }) => normalize(data).split('\n'))
    .catch(() => [])
    .then(
      (lines) =>
        new Map(lines.map((it) => it.trim().split(' ') as [string, string])),
    ));

/** An error prevents the submit */
export async function checkDescription(
  description: string,
): Promise<{ error?: string }> {
  const text = description.trim();
  // Fewer digits can be an IMEI or a build number
  if (/^[\da-f]{64,}$/i.test(text.replace(/0x|[\s,;:-]/gi, ''))) {
    return { error: 'This looks like a log, paste it in the box below' };
  }
  if (maxLength && text.length > maxLength) {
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

  return {};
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

/** Empty the stored descriptions that the form would reject */
export const hideRejectedDescriptions = (items: { description?: string }[]) =>
  Promise.all(
    items.map(async (it) => {
      if (it.description && (await checkDescription(it.description)).error) {
        it.description = '';
      }
    }),
  );
