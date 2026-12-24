export interface GitHubTelemetry {
  publicRepos: number;
  lastPush: string;
  languages: { name: string; pct: number; color: string }[];
  source: 'live' | 'cached';
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#38bdf8',
  JavaScript: '#f5d08a',
  HTML: '#fb7185',
  CSS: '#a78bfa',
  Python: '#34d399',
  Other: '#94a3b8',
};

const FALLBACK: GitHubTelemetry = {
  publicRepos: 9,
  lastPush: 'Active 2026',
  languages: [
    { name: 'HTML', pct: 43, color: LANG_COLORS.HTML },
    { name: 'JavaScript', pct: 29, color: LANG_COLORS.JavaScript },
    { name: 'TypeScript', pct: 14, color: LANG_COLORS.TypeScript },
    { name: 'Python', pct: 14, color: LANG_COLORS.Python },
  ],
  source: 'cached',
};

export async function fetchGitHubTelemetry(username: string): Promise<GitHubTelemetry> {
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`),
      fetch(`https://api.github.com/users/${username}/repos?sort=pushed&per_page=30`),
    ]);
    if (!userRes.ok || !reposRes.ok) return FALLBACK;

    const user = (await userRes.json()) as { public_repos?: number };
    const repos = (await reposRes.json()) as Array<{ language: string | null; pushed_at?: string }>;

    const counts: Record<string, number> = {};
    let latestPush = '';
    for (const r of repos) {
      if (r.pushed_at && r.pushed_at > latestPush) latestPush = r.pushed_at;
      if (r.language) counts[r.language] = (counts[r.language] ?? 0) + 1;
    }

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const languages =
      total > 0
        ? Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([name, c]) => ({
              name,
              pct: Math.max(8, Math.round((c / total) * 100)),
              color: LANG_COLORS[name] ?? LANG_COLORS.Other,
            }))
        : FALLBACK.languages;

    const formattedPush = latestPush
      ? new Date(latestPush).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : FALLBACK.lastPush;

    return {
      publicRepos: user.public_repos ?? FALLBACK.publicRepos,
      lastPush: formattedPush,
      languages,
      source: 'live',
    };
  } catch {
    return FALLBACK;
  }
}
