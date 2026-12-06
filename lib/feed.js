import { sql } from "@/lib/db";

// Loads posts with their photos, comments, replies and likes.
// Pass an email to load only that person's posts.
export async function loadFeed({ email = null } = {}) {
  const posts = email
    ? await sql`
        SELECT id, place, hike_date::text AS hike_date, story, user_name, user_email,
               created_at::text AS created_at
        FROM posts WHERE user_email = ${email}
        ORDER BY created_at DESC`
    : await sql`
        SELECT id, place, hike_date::text AS hike_date, story, user_name, user_email,
               created_at::text AS created_at
        FROM posts
        ORDER BY created_at DESC`;

  const images = await sql`SELECT id, post_id, image_url FROM post_images ORDER BY id`;
  const comments = await sql`
    SELECT id, post_id, parent_id, user_name, user_email, body, created_at::text AS created_at
    FROM comments ORDER BY created_at ASC`;
  const postLikes = await sql`SELECT post_id, user_email FROM post_likes`;
  const commentLikes = await sql`SELECT comment_id, user_email FROM comment_likes`;

  const map = new Map(
    posts.map((p) => [p.id, { ...p, photos: [], comments: [], likes: [], commentCount: 0 }])
  );

  for (const i of images) {
    map.get(i.post_id)?.photos.push({ id: i.id, url: i.image_url });
  }

  const nodes = new Map();
  for (const c of comments) {
    const post = map.get(c.post_id);
    if (!post) continue;
    post.commentCount++;
    nodes.set(c.id, { ...c, likes: [], replies: [] });
  }
  for (const c of comments) {
    const node = nodes.get(c.id);
    if (!node) continue;
    if (c.parent_id && nodes.get(c.parent_id)) {
      nodes.get(c.parent_id).replies.push(node);
    } else {
      map.get(c.post_id).comments.push(node);
    }
  }

  for (const l of postLikes) map.get(l.post_id)?.likes.push(l.user_email);
  for (const l of commentLikes) nodes.get(l.comment_id)?.likes.push(l.user_email);

  return Array.from(map.values());
}