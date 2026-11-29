import {
  computeLanguageShares,
  fetchGithubContributions,
  fetchGithubRepos,
  fetchGithubUser,
} from "@/lib/github";
import GithubCardClient from "./githubCardClient";

const EXCLUDED_REPOS = new Set(["salehalobaylan", "salehspace"]);

export default async function GithubCard({
  username = "salehalobaylan",
}: {
  username?: string;
}) {
  try {
    const [user, rawRepos, contributions] = await Promise.all([
      fetchGithubUser(username),
      fetchGithubRepos(username, { limit: 30, sort: "pushed", direction: "desc" }),
      fetchGithubContributions(username),
    ]);

    const languages = computeLanguageShares(rawRepos, 5);
    const activeRepos = rawRepos
      .filter(
        (repo) =>
          !repo.fork &&
          !repo.archived &&
          !EXCLUDED_REPOS.has(repo.name.toLowerCase())
      )
      .slice(0, 6);

    return (
      <GithubCardClient
        user={user}
        repos={activeRepos}
        contributions={contributions}
        languages={languages}
      />
    );
  } catch {
    return (
      <div className="w-full max-w-4xl mx-auto py-12 text-center">
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#40E0D0] text-[#054A47] font-semibold text-sm hover:opacity-90 transition"
        >
          GitHub ↗
        </a>
      </div>
    );
  }
}
