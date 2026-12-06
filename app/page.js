import { auth } from "@/auth";
import { loadFeed } from "@/lib/feed";
import UploadForm from "./components/UploadForm";
import Nav from "./components/Nav";
import Feed from "./components/Feed";
import { login } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }) {
  const sp = (await searchParams) || {};
  const q = (sp.q || "").trim();
  const qLower = q.toLowerCase();
  const session = await auth();
  const me = session?.user?.email || null;
  const mine = sp.view === "mine" && !!me;

  const all = await loadFeed();
  const mineList = me ? all.filter((p) => p.user_email === me) : [];

  // Unique people who have posted, with their adventure counts
  const peopleMap = new Map();
  for (const p of all) {
    const entry = peopleMap.get(p.user_email) || { email: p.user_email, name: p.user_name, count: 0 };
    entry.count++;
    peopleMap.set(p.user_email, entry);
  }
  const people = Array.from(peopleMap.values());

  // Search matches the adventure name OR the person's name
  const matchingPeople = q
    ? people.filter((p) => (p.name || "").toLowerCase().includes(qLower))
    : [];

  const base = mine ? mineList : all;
  const visible = q
    ? base.filter(
        (p) =>
          p.place.toLowerCase().includes(qLower) ||
          (p.user_name || "").toLowerCase().includes(qLower)
      )
    : base;

  const headingText = q
    ? `Results for "${q}"`
    : mine
      ? "Your adventures"
      : "Latest adventures";

  return (
    <>
      <Nav session={session} />

      <main>
        <p className="tagline">
          <strong>OutLand</strong> is where our friends share their adventures, from waterfalls and forest trails to the walks we take around Nairobi. Post your photos, tell the story of the place, and let others know how it was.
        </p>

        {session?.user ? (
          <UploadForm />
        ) : (
          <div className="login-box">
            <p>Sign in with Google to share your adventures and photos.</p>
            <form action={login}>
              <button type="submit">Sign in with Google</button>
            </form>
          </div>
        )}

        <div className="tabs">
          <a href="/" className={`tab ${!mine ? "active" : ""}`}>
            All adventures <span className="tab-count">{all.length}</span>
          </a>
          {me && (
            <a href="/?view=mine" className={`tab ${mine ? "active" : ""}`}>
              My adventures <span className="tab-count">{mineList.length}</span>
            </a>
          )}
        </div>

        <section className="search-card">
          <h2>Search adventures or adventurers</h2>
          <form action="/" method="get" className="search-form">
            {mine && <input type="hidden" name="view" value="mine" />}
            <input
              name="q"
              placeholder="Type a place or a person's name"
              defaultValue={q}
            />
            <button type="submit">Search</button>
          </form>

          {q && matchingPeople.length > 0 && (
            <div className="people-list">
              {matchingPeople.map((p) => (
                <a key={p.email} href={`/u/${encodeURIComponent(p.email)}`} className="person-chip">
                  {p.name} · {p.count} {p.count === 1 ? "adventure" : "adventures"}
                </a>
              ))}
            </div>
          )}

          {q && matchingPeople.length === 0 && visible.length === 0 && (
            <p className="meta">Nothing found for "{q}".</p>
          )}

          {!q && people.length > 0 && (
            <div className="people-list">
              {people.map((p) => (
                <a key={p.email} href={`/u/${encodeURIComponent(p.email)}`} className="person-chip">
                  {p.name} · {p.count}
                </a>
              ))}
            </div>
          )}
        </section>

        <h2 className="section-title">{headingText}</h2>

        {visible.length === 0 ? (
          !q && (
            <p className="meta">
              {mine ? "You haven't shared any adventures yet." : "No adventures shared yet. Be the first!"}
            </p>
          )
        ) : (
          <Feed posts={visible} me={me} />
        )}
      </main>
    </>
  );
}