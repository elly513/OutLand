import { auth } from "@/auth";
import { sql } from "@/lib/db";

export async function POST(req) {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await req.json();
  const place = body.place?.toString().trim();
  const hikeDate = body.hike_date?.toString() || null;
  const story = body.story?.toString().trim() || "";
  const imageUrls = Array.isArray(body.image_urls) ? body.image_urls : [];

  if (!place || imageUrls.length === 0) {
    return Response.json({ error: "Place and at least one photo are required." }, { status: 400 });
  }
  if (imageUrls.length > 20) {
    return Response.json({ error: "You can upload up to 20 photos per post." }, { status: 400 });
  }
  if (!imageUrls.every((u) => typeof u === "string" && u.startsWith("https://"))) {
    return Response.json({ error: "Invalid photo links." }, { status: 400 });
  }

  const [post] = await sql`
    INSERT INTO posts (place, hike_date, story, user_name, user_email)
    VALUES (${place}, ${hikeDate}, ${story}, ${session.user.name}, ${session.user.email})
    RETURNING id
  `;

  for (const url of imageUrls) {
    await sql`INSERT INTO post_images (post_id, image_url) VALUES (${post.id}, ${url})`;
  }

  return Response.json({ ok: true });
}