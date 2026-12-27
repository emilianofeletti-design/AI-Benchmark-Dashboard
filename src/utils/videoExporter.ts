import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

export interface VideoExportResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
  durationSec: number;
}

export interface CanvasVideoRecorder {
  format: 'mp4' | 'webm';
  stop: () => Promise<VideoExportResult>;
  abort: () => void;
}

const TARGET_FPS = 30;
const FRAME_DURATION_US = Math.round(1_000_000 / TARGET_FPS);

/**
 * Returns whether the browser can export a timeline video via either
 * WebCodecs MP4 (preferred for Facebook/WhatsApp/Instagram) or MediaRecorder.
 */
export function canExportTimelineVideo(): boolean {
  if (typeof window === 'undefined' || typeof HTMLCanvasElement === 'undefined') {
    return false;
  }
  const hasWebCodecs =
    typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  const hasMediaRecorder =
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';
  return hasWebCodecs || hasMediaRecorder;
}

/**
 * Returns true if the browser likely supports native Fast-Start MP4 (H.264) export.
 */
export function supportsMp4Export(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
    return true;
  }
  if (typeof MediaRecorder !== 'undefined') {
    return (
      MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42E01E') ||
      MediaRecorder.isTypeSupported('video/mp4')
    );
  }
  return false;
}

function computeEvenHdDimensions(srcW: number, srcH: number): {
  width: number;
  height: number;
} {
  const maxW = 1920;
  const maxH = 1080;
  let w = Math.max(320, srcW);
  let h = Math.max(240, srcH);

  const scale = Math.min(1, maxW / w, maxH / h);
  w = Math.floor((w * scale) / 2) * 2;
  h = Math.floor((h * scale) / 2) * 2;

  return {
    width: Math.max(2, w),
    height: Math.max(2, h),
  };
}

async function resolveSupportedH264Config(
  width: number,
  height: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }

  // H.264 High / Main / Constrained Baseline profiles accepted by Facebook, Instagram, WhatsApp & iOS/Android
  const codecs = [
    'avc1.64002a',
    'avc1.4d002a',
    'avc1.42002a',
    'avc1.640028',
    'avc1.4d0028',
    'avc1.42E01F',
  ];
  const accelerations: HardwareAcceleration[] = [
    'prefer-hardware',
    'prefer-software',
    'no-preference',
  ];

  for (const hardwareAcceleration of accelerations) {
    for (const codec of codecs) {
      const config: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate: 5_000_000,
        framerate: TARGET_FPS,
        bitrateMode: 'variable',
        hardwareAcceleration,
        avc: { format: 'avc' },
      };
      try {
        const support = await VideoEncoder.isConfigSupported(config);
        if (support.supported && support.config) {
          return support.config;
        }
      } catch {
        // Try next codec profile
      }
    }
  }
  return null;
}

// --- Pure client-side EBML WebM Duration patcher (fallback if WebCodecs MP4 unavailable) ---
// Chrome MediaRecorder produces WebM without the Segment>Info>Duration element,
// causing Facebook to report invalid durations (> 241 minutes).

function readVintSize(bytes: Uint8Array, offset: number): {
  value: number;
  length: number;
  isUnknown: boolean;
} | null {
  if (offset >= bytes.length) return null;
  const first = bytes[offset];
  if (first === 0) return null;

  let length = 1;
  let mask = 0x80;
  while (length <= 8 && (first & mask) === 0) {
    mask >>= 1;
    length++;
  }
  if (length > 8 || offset + length > bytes.length) return null;

  let value = first & (mask - 1);
  let allOnes = value === mask - 1;
  for (let i = 1; i < length; i++) {
    const b = bytes[offset + i];
    if (b !== 0xff) allOnes = false;
    value = value * 256 + b;
  }

  return { value, length, isUnknown: allOnes };
}

function readElementId(bytes: Uint8Array, offset: number): {
  id: number;
  length: number;
} | null {
  if (offset >= bytes.length) return null;
  const first = bytes[offset];
  if (first === 0) return null;

  let length = 1;
  let mask = 0x80;
  while (length <= 4 && (first & mask) === 0) {
    mask >>= 1;
    length++;
  }
  if (length > 4 || offset + length > bytes.length) return null;

  let id = 0;
  for (let i = 0; i < length; i++) {
    id = id * 256 + bytes[offset + i];
  }
  return { id, length };
}

function encodeVintSize(value: number, minLength = 1): Uint8Array {
  let length = Math.max(1, minLength);
  while (length < 8) {
    const maxVal = Math.pow(2, 7 * length) - 2;
    if (value <= maxVal) break;
    length++;
  }
  const out = new Uint8Array(length);
  let v = value;
  for (let i = length - 1; i >= 0; i--) {
    out[i] = v & 0xff;
    v = Math.floor(v / 256);
  }
  out[0] |= 1 << (8 - length);
  return out;
}

async function patchWebmDuration(blob: Blob, durationMs: number): Promise<Blob> {
  try {
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);

    let pos = 0;
    let segmentSizeOffset = -1;
    let segmentSizeInfo: { value: number; length: number; isUnknown: boolean } | null =
      null;
    let segmentDataStart = -1;
    let segmentDataEnd = bytes.length;

    // 1. Locate top-level Segment (0x18538067)
    while (pos < bytes.length) {
      const el = readElementId(bytes, pos);
      if (!el) break;
      const sz = readVintSize(bytes, pos + el.length);
      if (!sz) break;
      const dataStart = pos + el.length + sz.length;

      if (el.id === 0x18538067) {
        segmentSizeOffset = pos + el.length;
        segmentSizeInfo = sz;
        segmentDataStart = dataStart;
        segmentDataEnd = sz.isUnknown
          ? bytes.length
          : Math.min(bytes.length, dataStart + sz.value);
        break;
      }

      if (sz.isUnknown) break;
      pos = dataStart + sz.value;
    }

    if (segmentDataStart < 0 || !segmentSizeInfo) {
      return blob;
    }

    // 2. Locate Info (0x1549A966) inside Segment
    let infoSizeOffset = -1;
    let infoSizeInfo: { value: number; length: number; isUnknown: boolean } | null =
      null;
    let infoDataStart = -1;
    let infoDataEnd = -1;

    pos = segmentDataStart;
    while (pos < segmentDataEnd) {
      const el = readElementId(bytes, pos);
      if (!el) break;
      const sz = readVintSize(bytes, pos + el.length);
      if (!sz) break;
      const dataStart = pos + el.length + sz.length;

      if (el.id === 0x1549a966) {
        infoSizeOffset = pos + el.length;
        infoSizeInfo = sz;
        infoDataStart = dataStart;
        infoDataEnd = sz.isUnknown
          ? segmentDataEnd
          : Math.min(segmentDataEnd, dataStart + sz.value);
        break;
      }

      if (el.id === 0x1f43b675 || sz.isUnknown) {
        // Reached first Cluster without finding Info
        break;
      }
      pos = dataStart + sz.value;
    }

    if (infoDataStart < 0 || !infoSizeInfo || infoSizeInfo.isUnknown) {
      return blob;
    }

    // 3. Scan Info children for TimecodeScale (0x2AD7B1) and existing Duration (0x4489)
    let timecodeScale = 1_000_000; // default 1ms in nanoseconds
    let existingDurationOffset = -1;
    let existingDurationLen = 0;

    pos = infoDataStart;
    while (pos < infoDataEnd) {
      const el = readElementId(bytes, pos);
      if (!el) break;
      const sz = readVintSize(bytes, pos + el.length);
      if (!sz || sz.isUnknown) break;
      const dataStart = pos + el.length + sz.length;
      const dataEnd = dataStart + sz.value;
      if (dataEnd > infoDataEnd) break;

      if (el.id === 0x2ad7b1 && sz.value >= 1 && sz.value <= 8) {
        let scale = 0;
        for (let i = 0; i < sz.value; i++) {
          scale = scale * 256 + bytes[dataStart + i];
        }
        if (scale > 0) timecodeScale = scale;
      } else if (el.id === 0x4489 && (sz.value === 4 || sz.value === 8)) {
        existingDurationOffset = dataStart;
        existingDurationLen = sz.value;
      }
      pos = dataEnd;
    }

    const durationTicks = Math.max(
      1,
      (Math.max(100, durationMs) * 1_000_000) / timecodeScale
    );

    // Case A: Duration already exists — overwrite in-place
    if (existingDurationOffset >= 0) {
      const patched = new Uint8Array(bytes);
      const view = new DataView(patched.buffer);
      if (existingDurationLen === 8) {
        view.setFloat64(existingDurationOffset, durationTicks, false);
      } else {
        view.setFloat32(existingDurationOffset, durationTicks, false);
      }
      return new Blob([patched], { type: 'video/webm' });
    }

    // Case B: Insert 11-byte Duration element [0x44, 0x89, 0x88, ...float64BE] at end of Info
    const durationElement = new Uint8Array(11);
    durationElement[0] = 0x44;
    durationElement[1] = 0x89;
    durationElement[2] = 0x88; // VINT size = 8
    new DataView(durationElement.buffer).setFloat64(3, durationTicks, false);

    const newInfoDataSize = infoSizeInfo.value + durationElement.length;
    const newInfoSizeBytes = encodeVintSize(newInfoDataSize, infoSizeInfo.length);
    const infoSizeDelta = newInfoSizeBytes.length - infoSizeInfo.length;
    const totalInserted = durationElement.length + infoSizeDelta;

    const parts: Uint8Array[] = [];

    if (!segmentSizeInfo.isUnknown && segmentSizeOffset >= 0) {
      const newSegSize = segmentSizeInfo.value + totalInserted;
      const newSegSizeBytes = encodeVintSize(newSegSize, segmentSizeInfo.length);
      parts.push(bytes.subarray(0, segmentSizeOffset));
      parts.push(newSegSizeBytes);
      parts.push(
        bytes.subarray(
          segmentSizeOffset + segmentSizeInfo.length,
          infoSizeOffset
        )
      );
    } else {
      parts.push(bytes.subarray(0, infoSizeOffset));
    }

    parts.push(newInfoSizeBytes);
    parts.push(bytes.subarray(infoDataStart, infoDataEnd));
    parts.push(durationElement);
    parts.push(bytes.subarray(infoDataEnd));

    const totalLen = parts.reduce((acc, p) => acc + p.length, 0);
    const out = new Uint8Array(totalLen);
    let cursor = 0;
    for (const p of parts) {
      out.set(p, cursor);
      cursor += p.length;
    }

    return new Blob([out], { type: 'video/webm' });
  } catch {
    return blob;
  }
}

/**
 * Starts recording the given canvas into a standards-compliant Fast-Start MP4 (H.264)
 * using WebCodecs + mp4-muxer (compatible with Facebook, Instagram, WhatsApp, X, LinkedIn).
 * Automatically falls back to MediaRecorder (MP4 or duration-patched WebM) on older browsers.
 */
export async function startCanvasVideoRecording(
  sourceCanvas: HTMLCanvasElement,
  backgroundFill: string
): Promise<CanvasVideoRecorder> {
  const { width, height } = computeEvenHdDimensions(
    sourceCanvas.width || sourceCanvas.clientWidth || 1280,
    sourceCanvas.height || sourceCanvas.clientHeight || 640
  );

  const h264Config = await resolveSupportedH264Config(width, height);

  if (h264Config) {
    // Primary path: True Fast-Start H.264 MP4 with exact microsecond timestamps & moov duration
    const encodeCanvas = document.createElement('canvas');
    encodeCanvas.width = width;
    encodeCanvas.height = height;
    const encodeCtx = encodeCanvas.getContext('2d', { alpha: false });

    if (encodeCtx) {
      const target = new ArrayBufferTarget();
      const muxer = new Muxer({
        target,
        video: {
          codec: 'avc',
          width,
          height,
          frameRate: TARGET_FPS,
        },
        fastStart: 'in-memory',
        firstTimestampBehavior: 'offset',
      });

      let encoderError: Error | null = null;
      const encoder = new VideoEncoder({
        output: (chunk, meta) => {
          muxer.addVideoChunk(chunk, meta);
        },
        error: (err) => {
          encoderError = err instanceof Error ? err : new Error(String(err));
        },
      });
      encoder.configure(h264Config);

      let frameIndex = 0;
      let stopped = false;

      const captureSingleFrame = () => {
        if (stopped || encoderError || encoder.state !== 'configured') return;
        if (encoder.encodeQueueSize >= 8) return;

        encodeCtx.fillStyle = backgroundFill;
        encodeCtx.fillRect(0, 0, width, height);
        encodeCtx.drawImage(sourceCanvas, 0, 0, width, height);

        const timestamp = frameIndex * FRAME_DURATION_US;
        const frame = new VideoFrame(encodeCanvas, {
          timestamp,
          duration: FRAME_DURATION_US,
        });
        try {
          // 2-second keyframe interval (60 frames @ 30fps) as recommended by Facebook Video Specs
          encoder.encode(frame, { keyFrame: frameIndex % 60 === 0 });
          frameIndex++;
        } finally {
          frame.close();
        }
      };

      // Capture frame 0 immediately, then at steady 30fps
      captureSingleFrame();
      const intervalId = window.setInterval(
        captureSingleFrame,
        1000 / TARGET_FPS
      );

      return {
        format: 'mp4',
        abort: () => {
          if (stopped) return;
          stopped = true;
          window.clearInterval(intervalId);
          try {
            if (encoder.state !== 'closed') encoder.close();
          } catch {
            // ignore
          }
        },
        stop: async () => {
          if (!stopped) {
            captureSingleFrame();
            stopped = true;
            window.clearInterval(intervalId);
          }

          if (encoderError) {
            try {
              if (encoder.state !== 'closed') encoder.close();
            } catch {
              // ignore
            }
            throw encoderError;
          }

          if (encoder.state === 'configured') {
            await encoder.flush();
            encoder.close();
          }
          muxer.finalize();

          const blob = new Blob([target.buffer], { type: 'video/mp4' });
          return {
            blob,
            extension: 'mp4',
            mimeType: 'video/mp4',
            durationSec: frameIndex / TARGET_FPS,
          };
        },
      };
    }
  }

  // Fallback path: MediaRecorder without timeslice (avoids fragmented MP4 0-duration) + WebM EBML duration patcher
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof sourceCanvas.captureStream !== 'function'
  ) {
    throw new Error('Registrazione video non supportata da questo browser.');
  }

  const stream = sourceCanvas.captureStream(TARGET_FPS);
  const candidateTypes: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
    { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];

  const chosen =
    candidateTypes.find((c) => MediaRecorder.isTypeSupported(c.mime)) || {
      mime: 'video/webm',
      ext: 'webm' as const,
    };

  const recorder = new MediaRecorder(stream, {
    mimeType: chosen.mime,
    videoBitsPerSecond: 4_500_000,
  });

  const chunks: BlobPart[] = [];
  const startedAt = performance.now();

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  // Start WITHOUT timeslice so the container writes a single clean file with valid header
  recorder.start();

  return {
    format: chosen.ext,
    abort: () => {
      try {
        if (recorder.state === 'recording') recorder.stop();
      } catch {
        // ignore
      }
      stream.getTracks().forEach((t) => t.stop());
    },
    stop: () =>
      new Promise<VideoExportResult>((resolve, reject) => {
        const elapsedMs = Math.max(500, performance.now() - startedAt);
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          if (chunks.length === 0) {
            reject(new Error('Registrazione completata senza frame.'));
            return;
          }
          const rawType = chosen.ext === 'mp4' ? 'video/mp4' : 'video/webm';
          let blob = new Blob(chunks, { type: rawType });
          if (chosen.ext === 'webm') {
            blob = await patchWebmDuration(blob, elapsedMs);
          }
          resolve({
            blob,
            extension: chosen.ext,
            mimeType: rawType,
            durationSec: elapsedMs / 1000,
          });
        };
        recorder.onerror = () => {
          stream.getTracks().forEach((t) => t.stop());
          reject(new Error('Errore durante la finalizzazione del video.'));
        };
        if (recorder.state === 'recording') {
          recorder.stop();
        } else {
          stream.getTracks().forEach((t) => t.stop());
          reject(new Error('Registrazione già terminata.'));
        }
      }),
  };
}
