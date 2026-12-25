// Shared wording for away (vacation) mode — Settings → Away mode. The dates
// are US Eastern, like every other store date.

/** "January 5, 2027" from the away mode's end, or "" when there is none. */
export function backOnDate(awayMode) {
  if (!awayMode?.endsAt) return '';
  return new Date(awayMode.endsAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  });
}

/** One sentence for the site notice and page notes. */
export function awaySentence(awayMode) {
  const back = backOnDate(awayMode);
  return back
    ? `Our support team is on vacation until ${back}. Please contact us after the vacation ends.`
    : 'Our support team is on vacation. Please contact us after the vacation ends.';
}
