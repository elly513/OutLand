"use server";

import { auth, signIn, signOut } from "@/auth";
import { sql } from "@/lib/db";
import { revalidatePath } from "next/cache";

function refresh() {
  revalidatePath("/", "layout");
}

export async function login() {
  await signIn("google");
}

export async function logout() {
  await signOut();
}

export async function deletePost(formData) {
  const current = await auth();
  if (!current?.user?.email) return;
  const id = Number(formData.get("id"));
  await sql`DELETE FROM posts WHERE id = ${id} AND user_email = ${current.user.email}`;
  refresh();
}

export async function deletePhoto(formData) {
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
  refresh();
}

export async function addComment(formData) {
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
  refresh();
}

export async function deleteComment(formData) {
  const current = await auth();
  if (!current?.user?.email) return;
  const id = Number(formData.get("comment_id"));
  await sql`DELETE FROM comments WHERE id = ${id} AND user_email = ${current.user.email}`;
  refresh();
}

export async function togglePostLike(formData) {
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
  refresh();
}

export async function toggleCommentLike(formData) {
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
  refresh();
}