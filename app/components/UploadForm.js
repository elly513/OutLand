"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function UploadForm() {
  const router = useRouter();
  const fileInput = useRef(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);

  function keepImages(list) {
    return Array.from(list || []).filter((f) => f.type.startsWith("image/"));
  }

  function handlePick(e) {
    setFiles(keepImages(e.target.files));
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const images = keepImages(e.dataTransfer.files);
    if (images.length === 0) return;
    const dt = new DataTransfer();
    images.forEach((f) => dt.items.add(f));
    fileInput.current.files = dt.files;
    setFiles(images);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (files.length === 0) {
      setStatus("Please choose at least one photo.");
      return;
    }
    setBusy(true);
    setStatus("Publishing...");

    const res = await fetch("/api/posts", {
      method: "POST",
      body: new FormData(e.target),
    });
    const data = await res.json();

    if (res.ok) {
      e.target.reset();
      setFiles([]);
      setStatus("Posted! Thanks for sharing.");
      router.refresh();
    } else {
      setStatus(data.error || "Something went wrong.");
    }
    setBusy(false);
  }

  return (
    <form className="upload-card" onSubmit={handleSubmit}>
      <h2>Share a hike</h2>
      <p className="upload-sub">Share your latest adventure with friends.</p>

      <div className="form-stack">
        <div className="form-grid">
          <div>
            <label className="field-label" htmlFor="place">Place</label>
            <input id="place" name="place" placeholder="e.g. Karura Forest, Ragia Falls, Elephant Hills" required />
          </div>
          <div>
            <label className="field-label" htmlFor="hike_date">Date</label>
            <input id="hike_date" name="hike_date" type="date" />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="story">Experience</label>
          <textarea id="story" name="story" rows={4} placeholder="How was the place? Tell us about the experience." />
        </div>

        <label
          className={`dropzone ${dragging ? "dragging" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <span style={{ fontSize: "1.6rem" }}>📷</span>
          <strong>Tap to add photos</strong>
          <span>or drag and drop here (up to 10)</span>
          {files.length > 0 && (
            <span style={{ color: "var(--forest)", fontWeight: 600 }}>
              {files.length} photo{files.length > 1 ? "s" : ""} selected
            </span>
          )}
          <input
            ref={fileInput}
            className="visually-hidden"
            name="image"
            type="file"
            accept="image/*"
            multiple
            onChange={handlePick}
          />
        </label>

        <button type="submit" className="btn-block" disabled={busy}>
          {busy ? "Publishing..." : "Publish hike"}
        </button>
        {status && <p className="status">{status}</p>}
      </div>
    </form>
  );
}