"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import heic2any from "heic2any";

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif)$/i;
const HEIC_EXT = /\.(heic|heif)$/i;

function isImage(file) {
  return file.type.startsWith("image/") || IMAGE_EXT.test(file.name);
}

function isHeic(file) {
  return /heic|heif/i.test(file.type) || HEIC_EXT.test(file.name);
}

function toJpegName(name) {
  return name.replace(HEIC_EXT, ".jpg");
}

// Converts HEIC/HEIF to JPEG so every browser can show it.
// If both methods fail, the original file is uploaded so the post still saves.
async function toJpegIfNeeded(file) {
  if (!isHeic(file)) return file;

  // Method 1: heic2any library
  try {
    const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.85 });
    const blob = Array.isArray(out) ? out[0] : out;
    return new File([blob], toJpegName(file.name), { type: "image/jpeg" });
  } catch (err) {
    console.warn("heic2any failed, trying browser decoder", err);
  }

  // Method 2: the browser's own decoder (works on many iPhones and Safari)
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no blob"))), "image/jpeg", 0.85)
    );
    return new File([blob], toJpegName(file.name), { type: "image/jpeg" });
  } catch (err) {
    // Last resort: upload the original so the post still saves
    console.warn("Could not convert, uploading original", err);
    return file;
  }
}

export default function UploadForm() {
  const router = useRouter();
  const fileInput = useRef(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);

  function keepImages(list) {
    return Array.from(list || []).filter(isImage);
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
    const formEl = e.target;
    if (files.length === 0) {
      setStatus("Please choose at least one photo.");
      return;
    }
    if (files.length > 20) {
      setStatus("You can upload up to 20 photos per post.");
      return;
    }

    const form = new FormData(formEl);
    setBusy(true);

    try {
      const imageUrls = [];
      for (let i = 0; i < files.length; i++) {
        setStatus(`Preparing photo ${i + 1} of ${files.length}...`);
        const file = await toJpegIfNeeded(files[i]);

        setStatus(`Uploading photo ${i + 1} of ${files.length}...`);
        const safeName = file.name.replace(/\s+/g, "_");
        const blob = await upload(`hikes/${Date.now()}-${i}-${safeName}`, file, {
          access: "public",
          handleUploadUrl: "/api/upload",
        });
        imageUrls.push(blob.url);
      }

      setStatus("Saving your hike...");
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          place: form.get("place"),
          hike_date: form.get("hike_date"),
          story: form.get("story"),
          image_urls: imageUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");

      formEl.reset();
      setFiles([]);
      setStatus("Posted! Thanks for sharing.");
      router.refresh();
    } catch (err) {
      setStatus(err?.message || "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="upload-card" onSubmit={handleSubmit}>
      <h2>Share Your Outland Moment</h2>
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
          <span>or drag and drop here (up to 20)</span>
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
          {busy ? "Publishing..." : "Publish"}
        </button>
        {status && <p className="status">{status}</p>}
      </div>
    </form>
  );
}