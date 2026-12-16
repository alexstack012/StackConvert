export const imageFormats = {
  WebP: "image/webp",
  JPEG: "image/jpeg",
  PNG: "image/png",
};
export const videoFormats = {
  WebM: [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ],
  MP4: ["video/mp4;codecs=avc1", "video/mp4"],
};
export const videoMime = (name) =>
  videoFormats[name]?.find((type) =>
    window.MediaRecorder?.isTypeSupported(type),
  );
export function supportedImages() {
  const c = document.createElement("canvas");
  return Object.keys(imageFormats)
    .filter((k) =>
      c.toDataURL(imageFormats[k]).startsWith("data:" + imageFormats[k] + ";"),
    )
    .concat(["AVIF", "JXL", "SVG"]);
}
export const size = (n) =>
  n < 1024
    ? n + " B"
    : n < 1048576
      ? +(n / 1024).toFixed(1) + " KB"
      : +(n / 1048576).toFixed(2) + " MB";
export const scales = [1, 0.75, 0.5, 0.25];

const sourceFormats = {
  jpeg: "JPEG",
  jpg: "JPEG",
  jfif: "JPEG",
  pjpeg: "JPEG",
  png: "PNG",
  "x-png": "PNG",
  apng: "PNG",
  webp: "WebP",
  avif: "AVIF",
  jxl: "JXL",
  svg: "SVG",
  "svg+xml": "SVG",
  mp4: "MP4",
  m4v: "MP4",
  "x-m4v": "MP4",
  webm: "WebM",
};

export function sourceFormat(file) {
  const mime = file.type.toLowerCase().split(";")[0].trim();
  const extension = file.name.toLowerCase().match(/\.([^.]+)$/)?.[1];
  return sourceFormats[mime.split("/")[1]] ?? sourceFormats[extension];
}

export async function readImage(file) {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    return image;
  } catch {
    throw Error("This browser could not decode the image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function dimensions(image, scale) {
  return {
    width: Math.max(1, Math.round(image.naturalWidth * scale)),
    height: Math.max(1, Math.round(image.naturalHeight * scale)),
  };
}

function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function encodeImage(file, image, format, quality, scale, worker) {
  const { width, height } = dimensions(image, scale);
  if (
    format === "SVG" &&
    (file.type === "image/svg+xml" || /\.svg$/i.test(file.name))
  ) {
    const source = await dataUrl(file.slice(0, file.size, "image/svg+xml"));
    return svgImage(source, width, height);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (format === "JPEG") {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(image, 0, 0, width, height);
  if (worker) {
    const pixels = ctx.getImageData(0, 0, width, height);
    return new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) =>
        data.error ? reject(Error(data.error)) : resolve(data.blob);
      worker.onerror = () =>
        reject(Error("The image encoder could not be loaded."));
      worker.postMessage({ format, quality, pixels }, [pixels.data.buffer]);
    });
  }
  if (format === "SVG")
    return svgImage(canvas.toDataURL("image/png"), width, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b?.type === imageFormats[format]
          ? resolve(b)
          : reject(Error("Encoding failed for this format.")),
      imageFormats[format],
      quality / 100,
    ),
  );
}

function svgImage(source, width, height) {
  return new Blob(
    [
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        width +
        '" height="' +
        height +
        '" viewBox="0 0 ' +
        width +
        " " +
        height +
        '"><image width="100%" height="100%" href="' +
        source +
        '"/></svg>',
    ],
    { type: "image/svg+xml" },
  );
}
export async function convertVideo(file, format, bitrate, onProgress) {
  const v = document.createElement("video"),
    url = URL.createObjectURL(file);
  let stream, recorder;
  try {
    v.preload = "auto";
    v.playsInline = true;
    await new Promise((resolve, reject) => {
      v.onloadeddata = resolve;
      v.onerror = () => reject(Error("This browser could not read the video."));
      v.src = url;
    });
    if (!v.captureStream)
      throw Error(
        "Video encoding requires a browser with video capture support, such as Chrome or Edge.",
      );
    stream = v.captureStream();
    const chunks = [];
    recorder = new MediaRecorder(stream, {
      mimeType: videoMime(format),
      videoBitsPerSecond: bitrate * 1000000,
    });
    const result = new Promise((resolve, reject) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => reject(Error("Video encoding failed."));
      recorder.onstop = () =>
        chunks.length
          ? resolve(new Blob(chunks, { type: recorder.mimeType }))
          : reject(Error("No encoded video was produced."));
      v.onerror = () => reject(Error("Video playback failed during encoding."));
      v.ontimeupdate = () =>
        onProgress(Math.round((v.currentTime / v.duration) * 100) || 0);
      v.onended = () => {
        if (recorder.state !== "inactive") recorder.stop();
      };
    });
    recorder.start(500);
    await v.play();
    return await result;
  } finally {
    if (recorder && recorder.state !== "inactive") recorder.stop();
    v.pause();
    stream?.getTracks().forEach((track) => track.stop());
    v.removeAttribute("src");
    v.load();
    URL.revokeObjectURL(url);
  }
}
export function videoMetadata(file) {
  return new Promise((resolve) => {
    const video = document.createElement("video"),
      url = URL.createObjectURL(file);
    const finish = (value) => {
      video.onloadedmetadata = null;
      video.onerror = null;
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 10000);
    video.preload = "metadata";
    video.onloadedmetadata = () =>
      finish({
        seconds: Number.isFinite(video.duration) ? video.duration : null,
        width: video.videoWidth,
        height: video.videoHeight,
      });
    video.onerror = () => finish(null);
    video.src = url;
  });
}
