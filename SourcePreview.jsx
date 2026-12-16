import React, { useEffect, useState } from "react";
import {
  ScanEye,
  Image as ImageIcon,
  Film,
  ChevronLeft,
  ChevronRight,
  ImageOff,
} from "lucide-react";
import { size } from "./media";

function MediaFrame({ file, image }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const source = URL.createObjectURL(file);
    setUrl(source);
    return () => URL.revokeObjectURL(source);
  }, [file]);
  if (failed)
    return (
      <div className="preview-placeholder">
        <ImageOff />
        <span>This browser could not preview this file.</span>
      </div>
    );
  if (!url) return null;
  return image ? (
    <img
      className="source-media"
      src={url}
      alt={"Preview of " + file.name}
      onError={() => setFailed(true)}
    />
  ) : (
    <video
      className="source-media"
      src={url}
      aria-label={"First frame of " + file.name}
      preload="auto"
      muted
      playsInline
      disablePictureInPicture
      onError={() => setFailed(true)}
    />
  );
}

export function SourcePreview({ files, image, prepared }) {
  const [selectedId, setSelectedId] = useState(null);
  const index = Math.max(
    0,
    files.findIndex((f) => f.id === selectedId),
  );
  const item = files[index];
  const metadata = item && prepared[item.id];
  return (
    <section className="panel source-preview" aria-label="Source preview">
      <div className="panelhead">
        <span className="tile">
          <ScanEye />
        </span>
        <div>
          <h2>Source preview</h2>
          <p>{image ? "Original image" : "First video frame"}</p>
        </div>
        {files.length > 1 && (
          <span className="preview-count">
            {index + 1} / {files.length}
          </span>
        )}
      </div>
      <div className="preview-stage">
        {item ? (
          <MediaFrame key={item.id} file={item.file} image={image} />
        ) : (
          <div className="preview-placeholder">
            {image ? <ImageIcon /> : <Film />}
            <span>
              {image
                ? "Add an image to preview it here."
                : "Add a video to preview its first frame."}
            </span>
          </div>
        )}
      </div>
      {item && (
        <div className="preview-details">
          {files.length > 1 ? (
            <div className="preview-picker">
              <button
                type="button"
                aria-label="Previous preview"
                disabled={index === 0}
                onClick={() => setSelectedId(files[index - 1].id)}
              >
                <ChevronLeft />
              </button>
              <select
                value={item.id}
                aria-label="File to preview"
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {files.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.file.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Next preview"
                disabled={index === files.length - 1}
                onClick={() => setSelectedId(files[index + 1].id)}
              >
                <ChevronRight />
              </button>
            </div>
          ) : (
            <strong>{item.file.name}</strong>
          )}
          <p>
            {size(item.file.size)}
            {metadata?.width > 0 &&
              " · " + metadata.width + " × " + metadata.height + " px"}
          </p>
        </div>
      )}
    </section>
  );
}
