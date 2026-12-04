"use client";

import { useState } from "react";
import { createPortal } from "react-dom";

const menuItem = {
  background: "none",
  color: "#203020",
  textAlign: "left",
  padding: "0.6rem 1rem",
  borderRadius: 0,
  width: "100%",
  display: "block",
  textDecoration: "none",
  fontSize: "0.95rem",
};

const overlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(20, 35, 22, 0.55)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "1rem",
  zIndex: 1000,
};

const dialog = {
  background: "#ffffff",
  borderRadius: "14px",
  borderLeft: "6px solid #8bc34a",
  padding: "1.5rem",
  maxWidth: "360px",
  width: "100%",
  boxShadow: "0 12px 36px rgba(0, 0, 0, 0.25)",
};

const dialogButton = {
  padding: "0.6rem 1.1rem",
  borderRadius: "8px",
  fontSize: "0.95rem",
  border: "none",
  cursor: "pointer",
};

export default function PostMenu({ postId, place, isOwner, deleteAction }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setOpen(false);
    alert("Link copied!");
  }

  const shareText = encodeURIComponent(
    `Check out ${place} on OutLand: ${typeof window !== "undefined" ? window.location.href : ""}`
  );

  return (
    <div style={{ position: "absolute", top: "0.5rem", right: "0.5rem" }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{ background: "rgba(255,255,255,0.9)", color: "#1f4d2b", borderRadius: "50%", width: "2rem", height: "2rem", padding: 0, fontSize: "1.1rem" }}
        aria-label="Post options"
      >
        ⋮
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "2.4rem",
            background: "#fff",
            borderRadius: "8px",
            boxShadow: "0 2px 10px rgba(0,0,0,0.15)",
            minWidth: "180px",
            overflow: "hidden",
            zIndex: 10,
          }}
        >
          <button type="button" onClick={copyLink} style={menuItem}>Copy link</button>
          <a href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noreferrer" style={menuItem}>
            Share on WhatsApp
          </a>
          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setConfirming(true);
              }}
              style={{ ...menuItem, color: "#b23a3a" }}
            >
              Delete post
            </button>
          )}
        </div>
      )}

      {confirming &&
        createPortal(
          <div style={overlay} onClick={() => setConfirming(false)}>
            <div style={dialog} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: "0 0 0.5rem", color: "#1f4d2b", fontSize: "1.2rem" }}>
                Delete this post?
              </h3>
              <p style={{ margin: "0 0 1.25rem", color: "#203020", lineHeight: 1.5 }}>
                &ldquo;{place}&rdquo; and its photos and comments will be removed. This cannot be undone.
              </p>
              <div style={{ display: "flex", gap: "0.6rem", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  style={{ ...dialogButton, background: "#eef6e8", color: "#1f4d2b" }}
                >
                  Cancel
                </button>
                <form action={deleteAction} style={{ display: "inline" }}>
                  <input type="hidden" name="id" value={postId} />
                  <button type="submit" style={{ ...dialogButton, background: "#b23a3a", color: "#ffffff" }}>
                    Delete
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}