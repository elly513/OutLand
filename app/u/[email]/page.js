import { auth } from "@/auth";
import { loadFeed } from "@/lib/feed";
import Nav from "@/app/components/Nav";
import Feed from "@/app/components/Feed";

export const dynamic = "force-dynamic";

export default async function PersonPage({ params }) {
  const { email: raw } = await params;
  const email = decodeURIComponent(raw);
  const session = await auth();
  const me = session?.user?.email || null;

  const posts = await loadFeed({ email });
  const name = posts[0]?.user_name || "This adventurer";

  return (
    <>
      <Nav session={session} />
      <main>
        <a href="/" className="back-link">← Back to all adventures</a>
        <h2 className="section-title">{name}'s adventures</h2>
        <p className="meta">
          {posts.length} {posts.length === 1 ? "adventure" : "adventures"} shared
        </p>

        {posts.length === 0 ? (
          <p className="meta">No adventures shared by this person yet.</p>
        ) : (
          <Feed posts={posts} me={me} />
        )}
      </main>
    </>
  );
}