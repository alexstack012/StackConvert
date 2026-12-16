import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  ArrowLeftRight,
  BookOpen,
  History,
  ShieldCheck,
  ChevronDown,
  Image as ImageIcon,
  Video,
  Upload,
  SlidersHorizontal,
  Check,
  Minus,
  Info,
  FolderOpen,
  Film,
  FileCode2,
  Clock3,
} from "lucide-react";
import {
  videoMetadata,
  supportedImages,
  sourceFormat,
  videoFormats,
  videoMime,
  convertVideo,
  readImage,
  encodeImage,
  scales,
  dimensions,
} from "./media";
import { ConvertAction, Results } from "./Actions";
import { SourcePreview } from "./SourcePreview";
import "./style.css";
import { FileComparison, VideoReference } from "./Comparison";

const rows = [
  ["JPEG", "~100%", "Good", "No", "Legacy fallback", "#bd7528", "#fff1de"],
  [
    "PNG",
    "~100%",
    "Lossless",
    "Yes",
    "Graphics requiring precision",
    "#4575bc",
    "#eaf1ff",
  ],
  [
    "SVG",
    "~100%",
    "Excellent for vectors",
    "Yes",
    "Logos and icons",
    "#9468b6",
    "#f3ebfa",
  ],
  [
    "WebP",
    "97.3%",
    "Very good",
    "Yes",
    "Best single modern format for compatibility",
    "#31815d",
    "#e4f5e8",
  ],
  [
    "AVIF",
    "96.6%",
    "Excellent",
    "Yes",
    "Primary photographic format",
    "#63853c",
    "#edf4de",
  ],
  [
    "JPEG XL",
    "77.7%",
    "Excellent",
    "Yes",
    "Emerging alternative",
    "#987235",
    "#f8eedc",
  ],
  [
    "GIF",
    "~100%",
    "Poor",
    "Limited",
    "Avoid for most animations",
    "#b46990",
    "#f9eaf2",
  ],
];
function Reference() {
  return (
    <section className="panel reference">
      <div className="panelhead">
        <span className="tile">
          <BookOpen />
        </span>
        <div>
          <h2>Format reference</h2>
          <p>Compare image formats at a glance.</p>
        </div>
        <span className="count">7 formats</span>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Format",
                "Browser coverage",
                "Compression",
                "Transparency",
                "Recommendation",
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([f, c, k, a, r, color, bg]) => (
              <tr key={f}>
                <td>
                  <b className="tag" style={{ color, background: bg }}>
                    {f}
                  </b>
                </td>
                <td>
                  <div className="coverage">
                    <i>
                      <em style={{ width: (parseFloat(c) || 100) + "%" }} />
                    </i>
                    {c}
                    {f === "JPEG XL" ? "*" : ""}
                  </div>
                </td>
                <td>{k}</td>
                <td>
                  <span className="alpha">
                    {a === "Yes" ? <Check size={14} /> : <Minus size={14} />}{" "}
                    {a}
                  </span>
                </td>
                <td>{r}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small className="foot">
        <Info size={14} /> Coverage uses the supplied estimates. *Includes
        partial support.
      </small>
    </section>
  );
}
const imgs = supportedImages(),
  vids = Object.keys(videoFormats).filter(
    (k) => videoMime(k) && "captureStream" in HTMLVideoElement.prototype,
  );
const titles = ["File converter", "Format reference", "Conversion history"];
function App() {
  const [page, setPage] = useState(0),
    [mode, setMode] = useState("Image"),
    [preferredFormat, setFormat] = useState(imgs[0]),
    [quality, setQuality] = useState(80),
    [scale, setScale] = useState(1),
    [bitrate, setBitrate] = useState(3),
    [files, setFiles] = useState([]),
    [history, setHistory] = useState([]),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0),
    [drag, setDrag] = useState(false),
    [prepared, setPrepared] = useState({});

  const input = useRef(),
    running = useRef(false);

  const im = mode === "Image",
    options = im ? imgs : vids;

  const sources = new Set(files.map(({ file }) => sourceFormat(file)));
  const available = options.filter((option) => !sources.has(option));
  const format = available.includes(preferredFormat)
    ? preferredFormat
    : available[0] || "";

  useEffect(() => {
    let stale = false;
    setPrepared({});

    const worker =
      im && ["AVIF", "JXL"].includes(format) && files.length
        ? new Worker(new URL("./encoder.worker.js", import.meta.url), {
            type: "module",
          })
        : null;

    const update = (id, values) => {
      if (!stale) setPrepared((p) => ({ ...p, [id]: { ...p[id], ...values } }));
    };

    const timer = setTimeout(async () => {
      for (const { file, id } of files) {
        if (stale) return;
        try {
          if (!im) {
            update(id, await videoMetadata(file));
            continue;
          }
          const image = await readImage(file);
          update(id, dimensions(image, 1));
          if (!format) continue;
          const variants = {};
          for (const factor of scales) {
            if (stale) return;
            const blob = await encodeImage(
              file,
              image,
              format,
              quality,
              factor,
              worker,
            );
            variants[factor] = { ...dimensions(image, factor), blob };
            update(id, { variants: { ...variants } });
          }
        } catch (e) {
          update(id, { error: e.message });
        }
      }
      worker?.terminate();
    }, 120);
    return () => {
      stale = true;
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [files, format, quality, im]);


  function add(list) {
    if (busy) return;
    const all = Array.from(list),
      accepted = all.filter((f) =>
        im
          ? /^image\//.test(f.type) ||
            /\.(jpe?g|png|gif|webp|avif|svg|jxl)$/i.test(f.name)
          : /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v)$/i.test(f.name),
      );
    setFiles((p) => [
      ...p,
      ...accepted.map((file) => ({ file, id: crypto.randomUUID() })),
    ]);
    setMsg(
      all.length !== accepted.length
        ? "Choose " + mode.toLowerCase() + " files for this workspace."
        : "",
    );
  }

  function changeMode(m) {
    if (m === mode) return;
    setMode(m);
    setFiles([]);
    setPrepared({});
    setFormat((m === "Image" ? imgs : vids)[0] || "");
    setMsg("");
  }

  async function run() {
    if (running.current || !format) return;
    if (!files.length) {
      input.current.click();
      return;
    }
    running.current = true;
    setBusy(true);
    setProgress(0);
    setMsg("");
    await new Promise((resolve) => setTimeout(resolve, 80));
    const errors = [];
    let done = 0;
    for (const [index, { file, id }] of files.entries()) {
      try {
        if (prepared[id]?.error) throw Error(prepared[id].error);
        const b = im
          ? prepared[id].variants[scale].blob
          : await convertVideo(file, format, bitrate, (percent) => {
              if (Number.isFinite(percent))
                setProgress(
                  Math.min(
                    99,
                    Math.round(((index + percent / 100) / files.length) * 100),
                  ),
                );
            });
        const result = {
          id: crypto.randomUUID(),
          name:
            file.name.replace(/\.[^.]+$/, "") +
            "." +
            (format === "JPEG" ? "jpg" : format.toLowerCase()),
          dimensions: im
            ? prepared[id].variants[scale].width +
              " × " +
              prepared[id].variants[scale].height +
              " px"
            : "",
          from: file.size,
          to: b.size,
          url: URL.createObjectURL(b),
        };
        setHistory((p) => [result, ...p]);
        done++;
      } catch (e) {
        errors.push(file.name + " — " + e.message);
      }
      setProgress(Math.round(((index + 1) / files.length) * 100));
    }
    await new Promise((resolve) => setTimeout(resolve, 550));
    setMsg(
      [
        done
          ? done +
            " " +
            (done === 1 ? "file" : "files") +
            " converted. Ready to download."
          : "",
        ...errors,
      ]
        .filter(Boolean)
        .join(" "),
    );
    setBusy(false);
    running.current = false;
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <button
            className="brand"
            onClick={() => setPage(0)}
            aria-label="StackConvert home"
          >
            <span className="brandicon">
              <Layers size={24} />
            </span>
            StackConvert<span className="branddot">.</span>
          </button>
          <nav aria-label="Workspace">
            {titles.map((title, index) => {
              const Icon = [ArrowLeftRight, BookOpen, History][index];
              return (
                <button
                  key={title}
                  aria-current={page === index ? "page" : undefined}
                  onClick={() => setPage(index)}
                >
                  <Icon size={16} />
                  {title}
                  {index === 2 && history.length > 0 && (
                    <small>{history.length}</small>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="local-status" title="Files stay on your device">
            <ShieldCheck size={16} />
            Local processing
          </div>
        </div>
      </header>
      <main>
        {" "}
        <div className="content">
          <div className="eyebrow">
            <i />
            {page === 0 ? "CONVERSION STUDIO" : "WORKSPACE"}
          </div>
          <h1>{titles[page]}</h1>
          <p className="intro">
            {
              [
                "Convert and optimize images and videos, right in your browser.",
                "Compare file formats and browser playback support.",
                "Download files converted during this session.",
              ][page]
            }
          </p>
          {page !== 2 && (
            <div className="modes">
              {["Image", "Video"].map((m, i) => (
                <button
                  key={m}
                  disabled={busy}
                  className={mode === m ? "selected" : ""}
                  onClick={() => changeMode(m)}
                >
                  {i ? <Video /> : <ImageIcon />}
                  {m === "Image" ? "Images" : "Video"}
                </button>
              ))}
            </div>
          )}
          {page === 0 && (
            <>
              <div className="workgrid">
                <section className="panel upload">
                  <div className="panelhead">
                    <span className="tile">
                      <Upload />
                    </span>
                    <div>
                      <h2>Source files</h2>
                      <p>Add {im ? "images" : "videos"} to your workspace.</p>
                    </div>
                  </div>
                  <input
                    hidden
                    multiple
                    type="file"
                    accept={im ? "image/*" : "video/*"}
                    ref={input}
                    onChange={(e) => {
                      add(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div
                    className={"drop " + (drag ? "drag" : "")}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDrag(true);
                    }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDrag(false);
                      add(e.dataTransfer.files);
                    }}
                  >
                    <div className="art" aria-hidden="true">
                      <span className="paper back">
                        <FileCode2 />
                      </span>
                      <span className="paper mid">
                        <Film />
                      </span>
                      <span className="paper front">
                        {im ? <ImageIcon /> : <Film />}
                      </span>
                    </div>
                    <h3>Drop your {im ? "images" : "videos"} here</h3>
                    <p>or choose files from your device</p>
                    <button
                      className="browse"
                      disabled={busy}
                      onClick={() => input.current.click()}
                    >
                      <FolderOpen size={15} />
                      Browse files
                    </button>
                  </div>
                  {files.map((item) => (
                    <FileComparison
                      key={item.id}
                      item={item}
                      preview={prepared[item.id]}
                      image={im}
                      hasOutput={Boolean(format)}
                      scale={scale}
                      onScale={setScale}
                      bitrate={bitrate}
                      busy={busy}
                      onRemove={() =>
                        setFiles(files.filter((x) => x.id !== item.id))
                      }
                    />
                  ))}
                  <div className="types">
                    <Info size={14} />
                    {im
                      ? "JPG, PNG, WebP, AVIF, SVG, GIF and more"
                      : "MP4, WebM and other browser-readable videos"}
                  </div>
                </section>
                <SourcePreview files={files} image={im} prepared={prepared} />
                <section className="panel settings">
                  <div className="panelhead">
                    <span className="tile">
                      <SlidersHorizontal />
                    </span>
                    <div>
                      <h2>Output settings</h2>
                      <p>Fine-tune your {im ? "image" : "video"} export.</p>
                    </div>
                  </div>
                  <fieldset disabled={busy}>
                    <label>
                      Output format
                      <div className="select">
                        <select
                          value={format}
                          disabled={!format}
                          onChange={(e) => setFormat(e.target.value)}
                        >
                          {!format && (
                            <option value="">
                              {options.length
                                ? "No compatible batch output"
                                : "Unavailable"}
                            </option>
                          )}
                          {options.length > 0 &&
                            options.map((o) => (
                              <option
                                key={o}
                                value={o}
                                disabled={sources.has(o)}
                              >
                                {o === "JXL" ? "JPEG XL (.jxl)" : o}
                                {sources.has(o) && " (source format)"}
                              </option>
                            ))}
                        </select>
                        <ChevronDown />
                      </div>
                    </label>
                    {!format && options.length > 0 && (
                      <p className="vnote" role="status">
                        Every available output format is present in this batch.
                        Remove one source type to enable it as an output.
                      </p>
                    )}
                    {im ? (
                      <>
                        {format === "SVG" && (
                          <p className="vnote">
                            SVG sources retain vector detail. Bitmap sources are
                            embedded as PNG images.
                          </p>
                        )}
                        <label className="range">
                          Quality{" "}
                          <output>
                            {["PNG", "SVG"].includes(format)
                              ? "Lossless"
                              : quality + "%"}
                          </output>
                          <input
                            type="range"
                            disabled={["PNG", "SVG"].includes(format)}
                            min="1"
                            max="100"
                            value={quality}
                            style={{ "--pct": quality + "%" }}
                            onChange={(e) => setQuality(+e.target.value)}
                          />
                        </label>
                        <div className="ends">
                          <span>Smaller file</span>
                          <span>Higher quality</span>
                        </div>
                        <label>
                          Resize
                          <div className="select">
                            <select
                              value={scale}
                              onChange={(e) => setScale(+e.target.value)}
                            >
                              <option value="1">Original dimensions</option>
                              {[0.75, 0.5, 0.25].map((v) => (
                                <option value={v} key={v}>
                                  {v * 100}% of original
                                </option>
                              ))}
                            </select>
                            <ChevronDown />
                          </div>
                        </label>
                      </>
                    ) : (
                      <>
                        <label>
                          Video bitrate
                          <div className="select">
                            <select
                              value={bitrate}
                              onChange={(e) => setBitrate(+e.target.value)}
                            >
                              {[1, 2, 3, 5, 8].map((n) => (
                                <option key={n} value={n}>
                                  {n} Mbps
                                </option>
                              ))}
                            </select>
                            <ChevronDown />
                          </div>
                        </label>
                        <p className="vnote">
                          Video encoding runs in real time. Keep this tab open
                          until it finishes.
                        </p>
                      </>
                    )}
                    <ConvertAction
                      busy={busy}
                      progress={progress}
                      image={im}
                      disabled={
                        !format ||
                        (im &&
                          files.some(
                            ({ id }) =>
                              !prepared[id]?.variants?.[scale] &&
                              !prepared[id]?.error,
                          ))
                      }
                      onClick={run}
                    />
                  </fieldset>
                </section>
              </div>
              {files.some((x) =>
                /image\/(gif|webp|avif|png)/.test(x.file.type),
              ) && (
                <p className="notice">
                  Animated images export as a single still frame.
                </p>
              )}
              {!options.length && (
                <p>
                  This browser does not support video encoding. Try Chrome or
                  Edge.
                </p>
              )}
              {msg && (
                <p
                  role="status"
                  className={
                    msg.includes("Ready to download.")
                      ? "success-notice"
                      : "notice"
                  }
                >
                  {msg.includes("Ready to download.") && <Check size={18} />}
                  {msg}
                </p>
              )}
              {history.length > 0 && <Results history={history} />}
            </>
          )}
          {page !== 2 ? (
            im ? (
              <Reference />
            ) : (
              <VideoReference />
            )
          ) : history.length ? (
            <Results history={history} />
          ) : (
            <section className="panel empty">
              <Clock3 />
              <h2>No conversions yet</h2>
              <p>Your converted files will appear here.</p>
              <button className="browse" onClick={() => setPage(0)}>
                Open file converter
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
