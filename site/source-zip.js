/* Client-side ZIP builder for source bundles.
 * No server-side archive is generated: files are fetched from `source/` and
 * packed into a standard ZIP (deflate-raw when supported, store fallback).
 */
(() => {
  "use strict";

  const CRC_TABLE = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    CRC_TABLE[n] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  // Fixed DOS timestamp (2026-01-01 00:00:00) keeps client zips reproducible.
  const FIXED_TIME = 0;
  const FIXED_DATE = (46 << 9) | (1 << 5) | 1;
  const UTF8_FLAG = 0x0800;

  const STORE_EXTENSIONS = new Set([
    ".mp4",
    ".m4v",
    ".mov",
    ".webm",
    ".mkv",
    ".mp3",
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif",
    ".zip",
    ".gz",
    ".woff",
    ".woff2",
    ".pdf",
  ]);

  function shouldCompress(name) {
    const lower = String(name || "").toLowerCase();
    const dot = lower.lastIndexOf(".");
    if (dot < 0) return true;
    return !STORE_EXTENSIONS.has(lower.slice(dot));
  }

  async function deflateRaw(bytes) {
    if (typeof CompressionStream !== "function") return null;
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      const buffer = await new Response(stream).arrayBuffer();
      return new Uint8Array(buffer);
    } catch {
      return null;
    }
  }

  function localHeader(nameBytes, method, crc, compressedSize, uncompressedSize) {
    const header = new Uint8Array(30 + nameBytes.length);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, UTF8_FLAG, true);
    view.setUint16(8, method, true);
    view.setUint16(10, FIXED_TIME, true);
    view.setUint16(12, FIXED_DATE, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, compressedSize, true);
    view.setUint32(22, uncompressedSize, true);
    view.setUint16(26, nameBytes.length, true);
    view.setUint16(28, 0, true);
    header.set(nameBytes, 30);
    return header;
  }

  function centralHeader(nameBytes, method, crc, compressedSize, uncompressedSize, mode, offset) {
    const header = new Uint8Array(46 + nameBytes.length);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 0x031e, true);
    view.setUint16(6, 20, true);
    view.setUint16(8, UTF8_FLAG, true);
    view.setUint16(10, method, true);
    view.setUint16(12, FIXED_TIME, true);
    view.setUint16(14, FIXED_DATE, true);
    view.setUint32(16, crc, true);
    view.setUint32(20, compressedSize, true);
    view.setUint32(24, uncompressedSize, true);
    view.setUint16(28, nameBytes.length, true);
    view.setUint16(30, 0, true);
    view.setUint16(32, 0, true);
    view.setUint16(34, 0, true);
    view.setUint16(36, 0, true);
    view.setUint32(38, mode * 0x10000, true);
    view.setUint32(42, offset, true);
    header.set(nameBytes, 46);
    return header;
  }

  /**
   * Pack in-memory entries into a ZIP Blob.
   * @param {{ name: string, data: Uint8Array, mode?: number }[]} entries
   * @param {{ onProgress?: (done: number, total: number, name: string) => void }} [options]
   * @returns {Promise<Blob>}
   */
  async function createZipFromEntries(entries, options = {}) {
    const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
    const parts = [];
    const central = [];
    const encoder = new TextEncoder();
    let offset = 0;
    for (let i = 0; i < sorted.length; i++) {
      const entry = sorted[i];
      const raw = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
      const nameBytes = encoder.encode(entry.name);
      const crc = crc32(raw);
      let method = 0;
      let payload = raw;
      if (shouldCompress(entry.name)) {
        const deflated = await deflateRaw(raw);
        if (deflated && deflated.length < raw.length) {
          method = 8;
          payload = deflated;
        }
      }
      const executable = Number.isInteger(entry.mode) && (entry.mode & 0o111) !== 0;
      const mode = executable ? 0o100755 : 0o100644;
      const local = localHeader(nameBytes, method, crc, payload.length, raw.length);
      central.push(centralHeader(nameBytes, method, crc, payload.length, raw.length, mode, offset));
      parts.push(local, payload);
      offset += local.length + payload.length;
      if (options.onProgress) options.onProgress(i + 1, sorted.length, entry.name);
    }
    const centralStart = offset;
    let centralSize = 0;
    for (const header of central) {
      parts.push(header);
      centralSize += header.length;
    }
    const eocd = new Uint8Array(22);
    const view = new DataView(eocd.buffer);
    view.setUint32(0, 0x06054b50, true);
    view.setUint16(4, 0, true);
    view.setUint16(6, 0, true);
    view.setUint16(8, sorted.length, true);
    view.setUint16(10, sorted.length, true);
    view.setUint32(12, centralSize, true);
    view.setUint32(16, centralStart, true);
    view.setUint16(20, 0, true);
    parts.push(eocd);
    return new Blob(parts, { type: "application/zip" });
  }

  /**
   * Fetch archive manifest files and pack them in the browser.
   * @param {{ path: string, url: string, mode?: number }[]} files
   * @param {{ onProgress?: (done: number, total: number, path: string) => void }} [options]
   * @returns {Promise<Blob>}
   */
  async function createZipFromFiles(files, options = {}) {
    const entries = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const response = await fetch(file.url);
      if (!response.ok) {
        throw new Error(`Failed to fetch ${file.path || file.url}: HTTP ${response.status}`);
      }
      const data = new Uint8Array(await response.arrayBuffer());
      entries.push({ name: file.path || file.name, data, mode: file.mode });
      if (options.onProgress) options.onProgress(i + 1, files.length, file.path || "");
    }
    return createZipFromEntries(entries);
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  const api = { crc32, createZipFromEntries, createZipFromFiles, saveBlob };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof globalThis !== "undefined") globalThis.AitiSourceZip = api;
})();
