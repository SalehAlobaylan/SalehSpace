import HomeClient from "@/components/homeClient";
import GithubCard from "@/components/githubCard/githubCard";
import AuthButton from "@/components/admin/authButton";
import VisitorStats from "@/components/admin/visitorStats";
import { getPublicStoriesPayload } from "@/lib/commitStories";
import { promises as fs } from "fs";
import path from "path";

export const revalidate = 300; // ISR: revalidate every 5 minutes (plus instant revalidatePath on ingest)

export default async function Home({
  params,
}: {
  params: Promise<{ Locale: "en" | "ar" }>;
}) {
  const { Locale } = await params;
  const postsPath = path.join(process.cwd(), "public", "posts.json");
  const [postsData, storiesData] = await Promise.all([
    fs.readFile(postsPath, "utf8"),
    getPublicStoriesPayload(18, 12),
  ]);
  const posts = JSON.parse(postsData);

  return (
    <>
      <HomeClient
        githubSection={<GithubCard />}
        posts={posts}
        storiesData={storiesData}
      />
      <AuthButton />
      <VisitorStats locale={Locale} />
    </>
  );
}
