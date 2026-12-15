import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const outDir = path.join(__dirname, "data");
const outPath = path.join(outDir, "github.json");

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const QUERY = `
query($login: String!) {
  user(login: $login) {
    followers {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

function computeStreaks(days) {
  let longestLength = 0;
  let longestStart = null;
  let longestEnd = null;
  let longestDates = [];

  let runLength = 0;
  let runStart = null;
  let runDates = [];

  for (const day of days) {
    if (day.count > 0) {
      if (runLength === 0) runStart = day.date;
      runLength += 1;
      runDates.push(day.date);
      if (runLength > longestLength) {
        longestLength = runLength;
        longestStart = runStart;
        longestEnd = day.date;
        longestDates = [...runDates];
      }
    } else {
      runLength = 0;
      runStart = null;
      runDates = [];
    }
  }

  let currentLength = 0;
  let currentStart = null;
  let currentEnd = null;

  if (days.length > 0) {
    let idx = days.length - 1;
    if (days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
      idx -= 1;
    }
    if (days[idx].count > 0) {
      currentEnd = days[idx].date;
      while (idx >= 0 && days[idx].count > 0) {
        currentStart = days[idx].date;
        currentLength += 1;
        idx -= 1;
      }
    }
  }

  return {
    longest: {
      length: longestLength,
      startDate: longestStart,
      endDate: longestEnd,
      dates: longestDates,
    },
    current: {
      length: currentLength,
      startDate: currentStart,
      endDate: currentEnd,
    },
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("GITHUB_TOKEN not set; skipping fetch. Render will use sample data.");
    process.exit(0);
  }

  const config = JSON.parse(await readFile(configPath, "utf8"));
  const username = config.username;
  if (!username) {
    throw new Error("Missing username in profile/config.json");
  }

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${username}-profile-cards`,
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login: username },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL error ${response.status}: ${body}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user '${username}' not found`);
  }

  const repoNodes = user.repositories?.nodes ?? [];
  const totalStars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount ?? 0), 0);

  const langMap = new Map();
  let totalLangBytes = 0;
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      const size = edge.size ?? 0;
      if (!name || size <= 0) continue;
      totalLangBytes += size;
      const prev = langMap.get(name) ?? { name, color: edge.node?.color ?? null, size: 0 };
      prev.size += size;
      langMap.set(name, prev);
    }
  }

  const languages = [...langMap.values()]
    .sort((a, b) => b.size - a.size)
    .map((entry) => ({
      name: entry.name,
      color: entry.color,
      size: entry.size,
      percent: totalLangBytes > 0 ? (entry.size / totalLangBytes) * 100 : 0,
    }));

  const calendarWeeks = user.contributionsCollection?.contributionCalendar?.weeks ?? [];
  const days = [];
  for (const week of calendarWeeks) {
    for (const day of week.contributionDays ?? []) {
      days.push({
        date: day.date,
        count: day.contributionCount ?? 0,
        level: LEVEL_MAP[day.contributionLevel] ?? 0,
      });
    }
  }

  const totalContributions =
    user.contributionsCollection?.contributionCalendar?.totalContributions ??
    days.reduce((sum, d) => sum + d.count, 0);

  const commits =
    (user.contributionsCollection?.totalCommitContributions ?? 0) +
    (user.contributionsCollection?.restrictedContributionsCount ?? 0);

  const result = {
    fetchedAt: new Date().toISOString(),
    username,
    stats: {
      commits,
      prs: user.pullRequests?.totalCount ?? 0,
      issues: user.issues?.totalCount ?? 0,
      stars: totalStars,
      repos: user.repositories?.totalCount ?? repoNodes.length,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    calendar: {
      totalContributions,
      startDate: days[0]?.date ?? null,
      endDate: days[days.length - 1]?.date ?? null,
      days,
    },
    streak: computeStreaks(days),
  };

  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
  console.log(`Saved GitHub profile data to ${path.relative(rootDir, outPath)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
