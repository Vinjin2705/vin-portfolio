export default async function handler(
  req: { query?: { uri?: string }; url?: string },
  res: {
    status: (code: number) => { json: (body: unknown) => void };
    setHeader: (name: string, value: string) => void;
  },
) {
  const rawUri =
    req.query?.uri ??
    new URL(req.url ?? "/", "http://localhost").searchParams.get("uri") ??
    "";

  const match = rawUri.match(/^spotify:(playlist|album):([a-zA-Z0-9]+)$/);
  if (!match) {
    res.status(400).json({ error: "Invalid Spotify playlist or album URI", tracks: [] });
    return;
  }

  const [, kind, id] = match;
  try {
    const upstream = await fetch(`https://open.spotify.com/embed/${kind}/${id}`, {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });
    if (!upstream.ok) {
      res.status(upstream.status).json({ error: "Failed to fetch embed", tracks: [] });
      return;
    }
    const html = await upstream.text();
    const seen = new Set<string>();
    const tracks: string[] = [];
    for (const m of html.matchAll(/spotify:track:[a-zA-Z0-9]+/g)) {
      const uri = m[0];
      if (!seen.has(uri)) {
        seen.add(uri);
        tracks.push(uri);
      }
    }
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    res.status(200).json({ tracks });
  } catch {
    res.status(500).json({ error: "Upstream error", tracks: [] });
  }
}
