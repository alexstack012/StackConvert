import React from "react";
import { Check, FileImage, Film, X, BookOpen, Info } from "lucide-react";
import { scales, size } from "./media";

const pixels = (w, h) =>
  w && h ? w + " × " + h + " px" : "Reading dimensions…";
export function FileComparison({
  item,
  preview,
  image,
  hasOutput,
  scale,
  onScale,
  bitrate,
  busy,
  onRemove,
}) {
  const { file } = item,
    selected = preview?.variants?.[scale];
  const videoEstimate =
    hasOutput && preview?.seconds ? preview.seconds * bitrate * 125000 : null;
    
  return (
    <article className="comparison">
      <div className="file-heading">
        {image ? <FileImage size={17} /> : <Film size={17} />}
        <strong>{file.name}</strong>
        <button
          disabled={busy}
          aria-label={"Remove " + file.name}
          onClick={onRemove}
        >
          <X size={16} />
        </button>
      </div>
      <div className="metrics">
        <div>
          <small>Original</small>
          <strong>{size(file.size)}</strong>
          <span>{pixels(preview?.width, preview?.height)}</span>
        </div>
        <div>
          <small>{image ? "Selected output" : "Estimated video size"}</small>
          <strong>
            {selected
              ? size(selected.blob.size)
              : videoEstimate
                ? "≈ " + size(videoEstimate)
                : "—"}
          </strong>
          <span>
            {image
              ? selected
                ? pixels(selected.width, selected.height)
                : ""
              : "Excludes audio"}
          </span>
        </div>
      </div>
      {preview?.error && <p role="alert">{preview.error}</p>}
      {image && hasOutput && !preview?.error && (
        <table className="resize-table">
          <caption>Resize comparison</caption>
          <thead>
            <tr>
              <th>Scale</th>
              <th>Dimensions</th>
              <th>File size</th>
            </tr>
          </thead>
          <tbody>
            {scales.map((s) => {
              const v = preview?.variants?.[s];
              return (
                <tr key={s} className={s === scale ? "chosen" : ""}>
                  <td>
                    <button
                      disabled={busy}
                      aria-label={
                        "Use " + s * 100 + " percent dimensions for all images"
                      }
                      aria-pressed={s === scale}
                      onClick={() => onScale(s)}
                    >
                      {s * 100}% {s === scale && <Check size={13} />}
                    </button>
                  </td>
                  <td>
                    {preview?.width
                      ? pixels(
                          Math.max(1, Math.round(preview.width * s)),
                          Math.max(1, Math.round(preview.height * s)),
                        )
                      : "—"}
                  </td>
                  <td>{v ? size(v.blob.size) : "Measuring…"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </article>
  );
}

const videos = [
  ["MP4", ".mp4", "H.264", "Broad with H.264", "General-purpose web delivery"],
  [
    "WebM",
    ".webm",
    "VP9, AV1",
    "Broad; depends on codec",
    "Efficient web video",
  ],
  [
    "QuickTime",
    ".mov",
    "H.264, ProRes",
    "Limited; depends on platform",
    "Editing and production",
  ],
  ["Ogg", ".ogv", "Theora", "Limited for Theora", "Legacy video libraries"],
];
export function VideoReference() {
  return (
    <section className="panel reference">
      <div className="panelhead">
        <span className="tile">
          <BookOpen />
        </span>
        <div>
          <h2>Video format reference</h2>
          <p>Compare containers, codecs, and playback support.</p>
        </div>
        <span className="count">{videos.length} formats</span>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Format",
                "Extension",
                "Common codecs",
                "Browser playback",
                "Recommendation",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {videos.map(([name, ...cells]) => (
              <tr key={name}>
                <td>
                  <b className="tag video-tag">{name}</b>
                </td>
                {cells.map((c) => (
                  <td key={c}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small className="foot">
        <Info size={14} />
        Playback depends on the codecs inside the file.{" "}
        <a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Containers">
          MDN container guide
        </a>
      </small>
    </section>
  );
}
