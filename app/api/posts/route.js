import { auth } from "@/auth";
import { put } from "@vercel/blob";
import { sql } from "@/lib/db";

export async function POST(req) {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Please sign in first." }, { status: 401 });
  }

  const form = await req.formData();
  const place = form.get("place")?.toString().trim();
  const hikeDate = form.get("hike_date")?.toString() || null;
  const story = form.get("story")?.toString().trim() || "";
  const images = form
    .getAll("image")
    .filter((f) => typeof f !== "string" && f.size > 0);

  if (!place || images.length === 0) {
    return Response.json({ error: "Place and at least one photo are required." }, { status: 400 });
  }
  if (images.length > 10) {
    return Response.json({ error: "You can upload up to 10 photos per post." }, { status: 400 });
  }
  if (images.some((img) => img.size > 4 * 1024 * 1024)) {
    return Response.json({ error: "Each photo must be under 4MB." }, { status: 413 });
  }

  const urls = [];
  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    const safeName = image.name.replace(/\s+/g, "_");
    const blob = await put(`hikes/${Date.now()}-${i}-${safeName}`, image, {
      access: "public",
    });
    urls.push(blob.url);
  }

  const [post] = await sql`
    INSERT INTO posts (place, hike_date, story, user_name, user_email)
    VALUES (${place}, ${hikeDate}, ${story}, ${session.user.name}, ${session.user.email})
    RETURNING id
  `;

  for (const url of urls) {
    await sql`INSERT INTO post_images (post_id, image_url) VALUES (${post.id}, ${url})`;
  }

  return Response.json({ ok: true });
}