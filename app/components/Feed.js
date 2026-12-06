import { addComment, deleteComment, deletePhoto, deletePost, togglePostLike, toggleCommentLike } from "@/app/actions";
import PostMenu from "./PostMenu";
import PhotoViewer from "./PhotoViewer";

function profileHref(email) {
  return `/u/${encodeURIComponent(email)}`;
}

function CommentItem({ c, me, postId, isReply }) {
  const liked = me && c.likes.includes(me);
  return (
    <div className={isReply ? "comment reply" : "comment"}>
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
              ♥ {c.likes.length}
            </button>
          </form>
        ) : (
          <span className="comment-time">♥ {c.likes.length}</span>
        )}
        {me && !isReply && (
          <details>
            <summary>Reply</summary>
            <form action={addComment} className="comment-form">
              <input type="hidden" name="post_id" value={postId} />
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

export default function Feed({ posts, me }) {
  return (
    <div className="grid">
      {posts.map((post) => {
        const isOwner = me === post.user_email;
        const liked = me && post.likes.includes(me);
        return (
          <article key={post.id} className="card">
            <PostMenu
              postId={post.id}
              place={post.place}
              isOwner={isOwner}
              deleteAction={deletePost}
            />

            <PhotoViewer
              photos={post.photos}
              place={post.place}
              isOwner={isOwner}
              deletePhotoAction={deletePhoto}
            />

            <div className="card-body">
              <h3>{post.place}</h3>
              <div className="meta">
                {post.hike_date && <>Adventure date: {new Date(post.hike_date).toLocaleDateString()}</>}
                {post.user_name && (
                  <>
                    {" "}· by <a href={profileHref(post.user_email)}>{post.user_name}</a>
                  </>
                )}
                {post.photos.length > 1 && <> · {post.photos.length} photos</>}
              </div>
              <div className="meta">Posted {new Date(post.created_at).toLocaleDateString()}</div>
              <p>{post.story}</p>

              <div className="action-row">
                {me ? (
                  <form action={togglePostLike}>
                    <input type="hidden" name="post_id" value={post.id} />
                    <button type="submit" className={`pill ${liked ? "liked" : ""}`}>
                      ♥ {post.likes.length} {liked ? "Liked" : "Like"}
                    </button>
                  </form>
                ) : (
                  <span className="comment-time">♥ {post.likes.length}</span>
                )}
                <span className="comment-time">💬 {post.commentCount}</span>
              </div>

              <div className="comments-box">
                <strong className="comments-title">Comments ({post.commentCount})</strong>
                {post.comments.map((c) => (
                  <div key={c.id}>
                    <CommentItem c={c} me={me} postId={post.id} isReply={false} />
                    {c.replies.map((r) => (
                      <CommentItem key={r.id} c={r} me={me} postId={post.id} isReply={true} />
                    ))}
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
  );
}