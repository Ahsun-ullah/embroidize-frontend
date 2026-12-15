// Daily-free-design countdowns (Admin → Content → Countdown), e.g. /christmas.
//
// { slug, title, offerSlug, timezone, startDay, endDay, today, serverNow,
//   phase: 'upcoming' | 'running' | 'ended',
//   days: [{ day, index, state: 'past' | 'today' | 'future', opensAt, endsAt,
//            product: { _id, name, slug, image, isFree, available_file_types } | null }] }
//
// Future days never carry their design. Never throws: null = no countdown, and
// the page renders without its calendar.

export async function getCountdown(slug) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API_URL_PROD}/public/countdown/${encodeURIComponent(slug)}`,
      { cache: 'no-store', signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}
