const maxLength = Number(import.meta.env.PUBLIC_MAX_DESCRIPTION_LENGTH ?? 0);

/** An error prevents the submit */
export function checkDescription(description: string): { error?: string } {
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

  return {};
}

/** Empty the stored descriptions that the form would reject */
export const hideRejectedDescriptions = (items: { description?: string }[]) =>
  items.forEach((it) => {
    if (it.description && checkDescription(it.description).error) {
      it.description = '';
    }
  });
