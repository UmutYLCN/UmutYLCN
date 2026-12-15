export function getSampleData(username) {
  const days = [];
  const end = new Date("2026-12-15T00:00:00Z");
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364);

  let totalContributions = 0;
  for (let i = 0; i < 365; i += 1) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);

    // Deterministic pattern with a realistic 18-day longest streak and a 5-day current streak
    let count = 0;
    if (i >= 210 && i <= 227) {
      count = ((i * 3) % 7) + 3;
    } else if (i >= 360) {
      count = ((i * 5) % 6) + 2;
    } else {
      const noise = Math.sin(i * 1.73 + 0.5) * 10000;
      const frac = noise - Math.floor(noise);
      if (frac > 0.72) count = 8;
      else if (frac > 0.52) count = 4;
      else if (frac > 0.34) count = 2;
      else if (frac > 0.24) count = 1;
    }

    totalContributions += count;
    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
    days.push({ date: iso, count, level });
  }

  return {
    fetchedAt: null,
    username,
    stats: {
      commits: 412,
      prs: 28,
      issues: 14,
      stars: 19,
      repos: 13,
      followers: 14,
    },
    languages: [
      { name: "Swift", color: "#F05138", size: 460000, percent: 46 },
      { name: "Python", color: "#3572A5", size: 220000, percent: 22 },
      { name: "TypeScript", color: "#3178C6", size: 170000, percent: 17 },
      { name: "JavaScript", color: "#F1E05A", size: 100000, percent: 10 },
      { name: "Other", color: "#8B7470", size: 50000, percent: 5 },
    ],
    calendar: {
      totalContributions,
      startDate: days[0].date,
      endDate: days[days.length - 1].date,
      days,
    },
    streak: {
      longest: {
        length: 18,
        startDate: days[210].date,
        endDate: days[227].date,
        dates: days.slice(210, 228).map((d) => d.date),
      },
      current: {
        length: 5,
        startDate: days[360].date,
        endDate: days[364].date,
      },
    },
  };
}
