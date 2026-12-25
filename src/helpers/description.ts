import axios from 'axios';

/** Fewer digits can be an IMEI or a build number */
const MIN_HEXDUMP_DIGITS = 64;

const logError = 'This looks like a log, paste it in the box below';
// It doesn't say the word, that would help to get around the check
const blocklistError = "This description isn't allowed";

/** 0 if there's no limit */
const maxLength = Number(import.meta.env.PUBLIC_MAX_DESCRIPTION_LENGTH ?? 0);

const isTooLong = (description: string) =>
  maxLength > 0 && description.trim().length > maxLength;

/** Why the description can't be submitted, undefined if it's fine */
export async function getDescriptionError(description: string) {
  const text = description.trim();
  const digits = text.replace(/0x|[\s,;:-]/gi, '');
  if (digits.length >= MIN_HEXDUMP_DIGITS && /^[\da-f]+$/i.test(digits)) {
    return logError;
  }
  if (isTooLong(text)) {
    return `The description is too long, the limit is ${maxLength} characters`;
  }
  const isBlocked = await getBlocklistCheck();
  return isBlocked(text) ? blocklistError : undefined;
}

const minScore = Number(import.meta.env.PUBLIC_DESCRIPTION_HINT_THRESHOLD ?? 0);

/** Request of a description when there's none, undefined if it's disabled */
export const missingDescriptionHint =
  minScore > 0
    ? 'Can you add a description? E.g. device model, firmware version, carrier'
    : undefined;

/** Request of a better description, undefined if it isn't needed */
export async function getDescriptionHint(description: string) {
  // An empty field has its own hint, and one with an error doesn't need it
  if (!description.trim() || (await getDescriptionError(description))) {
    return undefined;
  }
  return scoreDescription(description) < minScore
    ? 'Can you add some details? E.g. device model, firmware version, carrier'
    : undefined;
}

/** Rows of a keyboard and alphabet, a piece of them isn't a real word */
const sequences = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'abcdefghijkl', 'xyz'];

/** They say little about the log, but good descriptions have them too */
const genericWords = new Set(
  'test tests testing demo sample example temp tmp unknown my the phone smartphone mobile device ue cap caps uecap uecaps capability capabilities combo combos log logs file upload rrc lte nr 4g 5g sa nsa endc en dc ca 测试'.split(
    ' ',
  ),
);

/**
 * How much the description says: the sum of the scores of its different words.
 * A model or two words usually get 3 or more, e.g. "S23" or "Pixel 8".
 */
export function scoreDescription(description: string): number {
  return [...new Set(getWords(description))].reduce(
    (sum, it) => sum + scoreWord(it),
    0,
  );
}

const getWords = (description: string): string[] =>
  description.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

function scoreWord(word: string): number {
  if (isGeneric(word) || isGibberish(word)) return 0;
  // These languages have no spaces between the words
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(word)) {
    return word.length;
  }
  if (/^\p{N}+$/u.test(word)) return 1;
  // Letters and digits: a model, a build, a band...
  if (/\p{N}/u.test(word)) return 3;
  return Math.min(word.length - 1, 2);
}

/** Also test1 and test123, but not the short ones: they can be models */
function isGeneric(word: string) {
  const stem = word.replace(/\d+$/, '');
  return genericWords.has(word) || (stem.length > 2 && genericWords.has(stem));
}

/** Words separated by one space, without accents and punctuation */
const normalize = (text: string) =>
  getWords(text.normalize('NFKD').replace(/\p{M}/gu, '')).join(' ');

let blocklist: Promise<string[]> | undefined;

async function loadBlocklist(url: string) {
  try {
    const { data, headers } = await axios.get<string>(url, {
      responseType: 'text',
      timeout: 5000,
    });
    // Some servers send a page instead of 404
    if (String(headers['content-type']).includes('html')) {
      throw new Error(`${url} isn't a text file`);
    }
    return data
      .split('\n')
      .map(normalize)
      .filter((it) => it);
  } catch (error) {
    // Uploads must work even without the list, retry at the next check
    console.error(error);
    blocklist = undefined;
    return [];
  }
}

/** Check if a text has at least one of the forbidden words, only whole ones */
async function getBlocklistCheck() {
  const url = import.meta.env.PUBLIC_DESCRIPTION_BLOCKLIST_PATH as string;
  if (!url) return () => false;
  const words = await (blocklist ??= loadBlocklist(url));
  return (description: string) => {
    const text = ` ${normalize(description)} `;
    return words.some((it) => text.includes(` ${it} `));
  };
}

/** Empty the stored descriptions that are too long or have forbidden words */
export async function hideBlockedDescriptions(
  items: { description?: string }[],
) {
  const isBlocked = await getBlocklistCheck();
  items.forEach((it) => {
    if (!it.description) return;
    if (isTooLong(it.description) || isBlocked(it.description)) {
      it.description = '';
    }
  });
}

/** Like aaaa, asdasdasd or qwerty */
function isGibberish(word: string) {
  if (/^(.)\1{3,}$/u.test(word)) return true;
  // Digits can repeat, e.g. 2020
  if (/\p{N}/u.test(word)) return false;

  const unit = /^(.{2,5}?)\1+/u.exec(word)?.[1] ?? word;
  const isRepeated =
    unit !== word &&
    unit.repeat(Math.ceil(word.length / unit.length)).startsWith(word);
  const isSequence =
    unit.length > 2 && sequences.some((it) => it.includes(unit));
  return isRepeated || isSequence;
}
