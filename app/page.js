import { auth, signIn, signOut } from "@/auth";
import { sql } from "@/lib/db";
import { revalidatePath } from "next/cache";
import UploadForm from "./components/UploadForm";
import PostMenu from "./components/PostMenu";
import PhotoViewer from "./components/PhotoViewer";

export const dynamic = "force-dynamic";

function MountainIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M1 20 L8.5 7 L13 14 L16 9.5 L23 20 Z" fill="#1F4D2B" />
      <path d="M8.5 7 L11 11.2 L9.2 10.4 L7.4 12.6 Z" fill="#8BC34A" />
    </svg>
  );
}

export default async function Home() {
  const session = await auth();
  const me = session?.user?.email || null;

  const posts = await sql`
    SELECT id, place, hike_date::text AS hike_date, story, user_name, user_email,
           created_at::text AS created_at
    FROM posts
    ORDER BY created_at DESC
  `;
  const images = await sql`SELECT id, post_id, image_url FROM post_images ORDER BY id`;
  const comments = await sql`
    SELECT id, post_id, parent_id, user_name, user_email, body, created_at::text AS created_at
    FROM comments
    ORDER BY created_at ASC
  `;
  const postLikes = await sql`SELECT post_id, user_email FROM post_likes`;
  const commentLikes = await sql`SELECT comment_id, user_email FROM comment_likes`;

  const imagesByPost = {};
  for (const img of images) {
    (imagesByPost[img.post_id] ||= []).push({ id: img.id, url: img.image_url });
  }

  const commentsByPost = {};
  const repliesByComment = {};
  const commentCountByPost = {};
  for (const c of comments) {
    commentCountByPost[c.post_id] = (commentCountByPost[c.post_id] || 0) + 1;
    if (c.parent_id) {
      (repliesByComment[c.parent_id] ||= []).push(c);
    } else {
      (commentsByPost[c.post_id] ||= []).push(c);
    }
  }

  const postLikesById = {};
  for (const l of postLikes) {
    (postLikesById[l.post_id] ||= []).push(l.user_email);
  }
  const commentLikesById = {};
  for (const l of commentLikes) {
    (commentLikesById[l.comment_id] ||= []).push(l.user_email);
  }

  async function login() {
    "use server";
    await signIn("google");
  }

  async function logout() {
    "use server";
    await signOut();
  }

  async function deletePost(formData) {
    "use server";
    const current = await auth();
    if (!current?.user?.email) return;
    const id = Number(formData.get("id"));
    await sql`DELETE FROM posts WHERE id = ${id} AND user_email = ${current.user.email}`;
    revalidatePath("/");
  }

  async function deletePhoto(formData) {
    "use server";
    const current = await auth();
    if (!current?.user?.email) return;
    const photoId = Number(formData.get("photo_id"));
    // Only the post's owner can remove a photo, and a post must keep at least one
    const rows = await sql`
      SELECT pi.post_id,
             (SELECT COUNT(*) FROM post_images x WHERE x.post_id = pi.post_id)::int AS total
      FROM post_images pi
      JOIN posts p ON p.id = pi.post_id
      WHERE pi.id = ${photoId} AND p.user_email = ${current.user.email}
    `;
    if (rows.length === 0 || rows[0].total <= 1) return;
    await sql`DELETE FROM post_images WHERE id = ${photoId}`;
    revalidatePath("/");
  }

  async function addComment(formData) {
    "use server";
    const current = await auth();
    if (!current?.user?.email) return;
    const postId = Number(formData.get("post_id"));
    const parentRaw = formData.get("parent_id")?.toString();
    const parentId = parentRaw ? Number(parentRaw) : null;
    const body = formData.get("body")?.toString().trim();
    if (!body) return;
    await sql`
      INSERT INTO comments (post_id, parent_id, user_name, user_email, body)
      VALUES (${postId}, ${parentId}, ${current.user.name}, ${current.user.email}, ${body})
    `;
    revalidatePath("/");
  }

  async function deleteComment(formData) {
    "use server";
    const current = await auth();
    if (!current?.user?.email) return;
    const id = Number(formData.get("comment_id"));
    await sql`DELETE FROM comments WHERE id = ${id} AND user_email = ${current.user.email}`;
    revalidatePath("/");
  }

  async function togglePostLike(formData) {
    "use server";
    const current = await auth();
    if (!current?.user?.email) return;
    const postId = Number(formData.get("post_id"));
    const removed = await sql`
      DELETE FROM post_likes WHERE post_id = ${postId} AND user_email = ${current.user.email}
      RETURNING post_id
    `;
    if (removed.length === 0) {
      await sql`INSERT INTO post_likes (post_id, user_email) VALUES (${postId}, ${current.user.email})`;
    }
    revalidatePath("/");
  }

  async function toggleCommentLike(formData) {
    "use server";
    const current = await auth();
    if (!current?.user?.email) return;
    const commentId = Number(formData.get("comment_id"));
    const removed = await sql`
      DELETE FROM comment_likes WHERE comment_id = ${commentId} AND user_email = ${current.user.email}
      RETURNING comment_id
    `;
    if (removed.length === 0) {
      await sql`INSERT INTO comment_likes (comment_id, user_email) VALUES (${commentId}, ${current.user.email})`;
    }
    revalidatePath("/");
  }

  function renderComment(c, isReply) {
    const likes = commentLikesById[c.id] || [];
    const liked = me && likes.includes(me);
    return (
      <div key={c.id} className={isReply ? "comment reply" : "comment"}>
        <div>
          <span className="comment-author">{c.user_name}</span>
          <span className="comment-time"> · {new Date(c.created_at).toLocaleString()}</span>
        </div>
        <div className="comment-text">{c.body}</div>
        <div className="action-row">
          {me ? (
            <form action={toggleCommentLike}>
              <input type="hidden" name="comment_id" value={c.id} />
              <button type="submit" className={`pill ${liked ? "liked" : ""}`}>
                ♥ {likes.length}
              </button>
            </form>
          ) : (
            <span className="comment-time">♥ {likes.length}</span>
          )}
          {me && !isReply && (
            <details>
              <summary>Reply</summary>
              <form action={addComment} className="comment-form">
                <input type="hidden" name="post_id" value={c.post_id} />
                <input type="hidden" name="parent_id" value={c.id} />
                <input name="body" placeholder="Write a reply..." required />
                <button type="submit">Reply</button>
              </form>
            </details>
          )}
          {me === c.user_email && (
            <form action={deleteComment}>
              <input type="hidden" name="comment_id" value={c.id} />
              <button type="submit" className="link-danger">Delete</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const initial = session?.user?.name?.charAt(0)?.toUpperCase() || "?";

  return (
    <>
      <nav className="navbar">
        <a href="/" className="brand">
          <MountainIcon />
          OutLand
        </a>
        <div className="nav-right">
          {session?.user ? (
            <>
              {session.user.image ? (
                <img className="avatar" src={session.user.image} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span className="avatar">{initial}</span>
              )}
              <span className="user-name">{session.user.name}</span>
              <form action={logout}>
                <button type="submit" className="btn-outline">Sign out</button>
              </form>
            </>
          ) : (
            <form action={login}>
              <button type="submit">Sign in</button>
            </form>
          )}
        </div>
      </nav>

      <main>
        <p className="tagline">
          <strong>OutLand</strong> is where our friends share the places we hike, from waterfalls and forest trails to the walks we take around Nairobi. Post your photos, tell the story of the place, and let others know how it was.
        </p>

        {session?.user ? (
          <UploadForm />
        ) : (
          <div className="login-box">
            <p>Sign in with Google to share your hikes and photos.</p>
            <form action={login}>
              <button type="submit">Sign in with Google</button>
            </form>
          </div>
        )}

        <h2 className="section-title">Latest hikes</h2>

        {posts.length === 0 ? (
          <p className="meta">No hikes shared yet. Be the first!</p>
        ) : (
          <div className="grid">
            {posts.map((post) => {
              const photos = imagesByPost[post.id] || [];
              const postComments = commentsByPost[post.id] || [];
              const likes = postLikesById[post.id] || [];
              const liked = me && likes.includes(me);
              const isOwner = me === post.user_email;
              const total = commentCountByPost[post.id] || 0;
              return (
                <article key={post.id} className="card">
                  <PostMenu
                    postId={post.id}
                    place={post.place}
                    isOwner={isOwner}
                    deleteAction={deletePost}
                  />

                  <PhotoViewer
                    photos={photos}
                    place={post.place}
                    isOwner={isOwner}
                    deletePhotoAction={deletePhoto}
                  />

                  <div className="card-body">
                    <h3>{post.place}</h3>
                    <div className="meta">
                      {post.hike_date ? `Hike: ${new Date(post.hike_date).toLocaleDateString()}` : ""}
                      {post.user_name ? ` · by ${post.user_name}` : ""}
                      {photos.length > 1 ? ` · ${photos.length} photos` : ""}
                    </div>
                    <div className="meta">Posted {new Date(post.created_at).toLocaleDateString()}</div>
                    <p>{post.story}</p>

                    <div className="action-row">
                      {me ? (
                        <form action={togglePostLike}>
                          <input type="hidden" name="post_id" value={post.id} />
                          <button type="submit" className={`pill ${liked ? "liked" : ""}`}>
                            ♥ {likes.length} {liked ? "Liked" : "Like"}
                          </button>
                        </form>
                      ) : (
                        <span className="comment-time">♥ {likes.length}</span>
                      )}
                      <span className="comment-time">💬 {total}</span>
                    </div>

                    <div className="comments-box">
                      <strong className="comments-title">Comments ({total})</strong>
                      {postComments.map((c) => (
                        <div key={c.id}>
                          {renderComment(c, false)}
                          {(repliesByComment[c.id] || []).map((r) => renderComment(r, true))}
                        </div>
                      ))}

                      {me ? (
                        <form action={addComment} className="comment-form">
                          <input type="hidden" name="post_id" value={post.id} />
                          <input name="body" placeholder="Write a comment..." required />
                          <button type="submit">Post</button>
                        </form>
                      ) : (
                        <p className="meta" style={{ marginTop: "0.6rem" }}>Sign in to comment.</p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}