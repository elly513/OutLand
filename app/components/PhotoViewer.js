"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function PhotoViewer({ photos, place, isOwner, deletePhotoAction }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const stripRef = useRef(null);

  function go(dir) {
    const el = stripRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  }

  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    }
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const viewer = (
    <div className="viewer-overlay" onClick={() => setOpen(false)}>
      <div className="viewer-box" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="viewer-close"
          onClick={() => setOpen(false)}
          aria-label="Close"
        >
          ×
        </button>

        {photos.length > 1 && (
          <button
            type="button"
            className="viewer-nav viewer-prev"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Previous photo"
          >
            ‹
          </button>
        )}

        <div
          className="viewer-strip"
          ref={stripRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {photos.map((p) => (
            <img key={p.id} src={p.url} alt={place} />
          ))}
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            className="viewer-nav viewer-next"
            onClick={() => go(1)}
            disabled={index >= photos.length - 1}
            aria-label="Next photo"
          >
            ›
          </button>
        )}

        <div className="viewer-caption">
          <span>
            <strong>{place}</strong>
            {photos.length > 1 ? ` · ${index + 1} / ${photos.length}` : ""}
          </span>
          {isOwner && photos.length > 1 && photos[index] && (
            <form
              action={deletePhotoAction}
              onSubmit={(e) => {
                if (!window.confirm("Remove this photo from the post?")) e.preventDefault();
              }}
            >
              <input type="hidden" name="photo_id" value={photos[index].id} />
              <button type="submit" className="viewer-remove">Remove photo</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div
        className={`cover ${photos.length > 1 ? "multi" : ""}`}
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
        style={{ cursor: "pointer" }}
      >
        {photos.map((p) => (
          <img key={p.id} src={p.url} alt={place} />
        ))}
      </div>

      {open && createPortal(viewer, document.body)}
    </>
  );
}