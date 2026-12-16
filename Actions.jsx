import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Download, Zap } from "lucide-react";
import { size } from "./media";

function lean(event) {
  if (event.pointerType !== "mouse") return;
  const area = event.currentTarget,
    bounds = area.getBoundingClientRect();
  const x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  const y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
  area.style.setProperty("--x", String(x));
  area.style.setProperty("--y", String(y));
}

export function ConvertAction({ busy, progress, disabled, onClick, image }) {
  if (busy)
    return (
      <div
        className="conversion-progress"
        role="progressbar"
        aria-label="Conversion progress"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i style={{ transform: "scaleX(" + progress / 100 + ")" }} />
        <span>Converting {image ? "images" : "videos"}…</span>
        <b>{progress}%</b>
      </div>
    );
  return (
    <div
      className="magnet-area"
      onPointerMove={disabled ? undefined : lean}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--x");
        e.currentTarget.style.removeProperty("--y");
      }}
    >
      <button className="convert" disabled={disabled} onClick={onClick}>
        <span className="magnet-label">
          <Zap size={16} />
          Convert {image ? "images" : "videos"}
        </span>
        <ArrowRight size={16} />
      </button>
    </div>
  );
}

function DownloadAction({ file }) {
  const [starting, setStarting] = useState(false),
    timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <>
      <a
        className="download-action"
        href={file.url}
        download={file.name}
        aria-label={"Download " + file.name}
        onClick={(e) => {
          if (starting) {
            e.preventDefault();
            return;
          }
          setStarting(true);
          timer.current = setTimeout(() => setStarting(false), 1000);
        }}
      >
        {starting ? (
          <>
            <i className="download-ring" />
            Starting…
          </>
        ) : (
          <>
            <Download size={16} />
            Download
          </>
        )}
      </a>
      <span className="visually-hidden" role="status">
        {starting ? "Download started for " + file.name : ""}
      </span>
    </>
  );
}

export function Results({ history }) {
  return (
    <div className="results">
      {history.map((h) => (
        <div className="result" key={h.id}>
          <span className="tile">
            <Check />
          </span>
          <div>
            <strong>{h.name}</strong>
            <p>
              {size(h.from)} → {size(h.to)} ·{" "}
              {Math.abs(Math.round((1 - h.to / h.from) * 100))}%{" "}
              {h.to > h.from ? "larger" : "smaller"}{" "}
              {h.dimensions && " · " + h.dimensions}
            </p>
          </div>
          <DownloadAction file={h} />
        </div>
      ))}
    </div>
  );
}
