import avif from "@jsquash/avif/codec/enc/avif_enc.js";
import avifWasm from "@jsquash/avif/codec/enc/avif_enc.wasm?url";
import { defaultOptions as avifOptions } from "@jsquash/avif/meta.js";
import jxl from "@jsquash/jxl/codec/enc/jxl_enc.js";
import jxlWasm from "@jsquash/jxl/codec/enc/jxl_enc.wasm?url";
import { defaultOptions as jxlOptions } from "@jsquash/jxl/meta.js";

const codecs = {
  AVIF: { load: avif, wasm: avifWasm, defaults: avifOptions },
  JXL: { load: jxl, wasm: jxlWasm, defaults: jxlOptions },
};
self.onmessage = async ({ data: { format, pixels, quality } }) => {
  try {
    const codec = codecs[format];
    codec.ready ??= codec.load({ locateFile: () => codec.wasm });
    const encoder = await codec.ready;
    const bytes = encoder.encode(
      new Uint8Array(pixels.data.buffer),
      pixels.width,
      pixels.height,
      { ...codec.defaults, quality },
    );
    if (!bytes?.length)
      throw Error("The encoder could not process this image.");
    self.postMessage({
      blob: new Blob([bytes], { type: "image/" + format.toLowerCase() }),
    });
  } catch (error) {
    self.postMessage({ error: String(error.message || error) });
  }
};
