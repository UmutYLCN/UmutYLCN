import sharp from "sharp";

/**
 * Loads avatar.jpg, crops tightly around the subject, sharpens & resizes to size x size,
 * optionally attenuates outer corner bokeh (vignette), removes plain/transparent background
 * -> shade 0, and quantizes foreground pixels into shades 1..numShades.
 */
export async function buildAvatarGrid(
  avatarPath,
  {
    size = 60,
    cropCfg = {},
    bgThreshold = 24,
    fit = "cover",
    vignette = 0,
    numShades = 10,
  } = {}
) {
  const img = sharp(avatarPath);
  const meta = await img.metadata();
  const srcW = meta.width ?? 460;
  const srcH = meta.height ?? 460;

  const left = Math.max(0, Math.round((cropCfg.left ?? 0.335) * srcW));
  const top = Math.max(0, Math.round((cropCfg.top ?? 0.275) * srcH));
  const width = Math.min(srcW - left, Math.round((cropCfg.width ?? 0.27) * srcW));
  const height = Math.min(srcH - top, Math.round((cropCfg.height ?? 0.2025) * srcH));

  const { data } = await img
    .extract({ left, top, width, height })
    .ensureAlpha()
    .sharpen({ sigma: 0.9 })
    .resize(size, size, {
      fit,
      kernel: sharp.kernel.lanczos3,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = [];
  const isBg = Array(size * size).fill(false);
  for (let i = 0; i < size * size; i += 1) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const alpha = data[i * 4 + 3];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    pixels.push({ r, g, b, alpha, lum });
    if (alpha < 128) {
      isBg[i] = true;
    }
  }

  // Estimate background color from opaque top corners
  const opaqueCornerIdx = [0, 1, size - 2, size - 1, size, size * 2 - 1].filter(
    (idx) => pixels[idx].alpha >= 128
  );
  const bgRef =
    opaqueCornerIdx.length > 0
      ? opaqueCornerIdx.reduce(
          (acc, idx) => ({
            r: acc.r + pixels[idx].r / opaqueCornerIdx.length,
            g: acc.g + pixels[idx].g / opaqueCornerIdx.length,
            b: acc.b + pixels[idx].b / opaqueCornerIdx.length,
          }),
          { r: 0, g: 0, b: 0 }
        )
      : null;

  // Flood-fill plain light background starting from opaque border pixels
  const queue = [];
  const tryPush = (idx) => {
    if (isBg[idx] || !bgRef || pixels[idx].alpha < 128) return;
    const p = pixels[idx];
    const dist = Math.hypot(p.r - bgRef.r, p.g - bgRef.g, p.b - bgRef.b);
    if (dist <= bgThreshold && p.lum >= 145) {
      isBg[idx] = true;
      queue.push(idx);
    }
  };

  if (bgRef) {
    for (let x = 0; x < size; x += 1) tryPush(x);
    for (let y = 0; y < Math.floor(size * 0.72); y += 1) {
      tryPush(y * size);
      tryPush(y * size + (size - 1));
    }

    while (queue.length > 0) {
      const idx = queue.shift();
      const x = idx % size;
      const y = Math.floor(idx / size);
      if (x > 0) tryPush(idx - 1);
      if (x < size - 1) tryPush(idx + 1);
      if (y > 0) tryPush(idx - size);
      if (y < size - 1) tryPush(idx + size);
    }
  }

  // Stretch foreground luminance percentiles (3%..97%) for sharp facial contrast
  const fgLums = pixels
    .map((p, idx) => (isBg[idx] ? null : p.lum))
    .filter((v) => v !== null)
    .sort((a, b) => a - b);

  const minLum = fgLums[Math.floor(fgLums.length * 0.03)] ?? 20;
  const maxLum = fgLums[Math.floor(fgLums.length * 0.97)] ?? 220;
  const span = Math.max(1, maxLum - minLum);

  const gridLight = [];
  const gridDark = [];

  for (let y = 0; y < size; y += 1) {
    const rowL = [];
    const rowD = [];
    for (let x = 0; x < size; x += 1) {
      const idx = y * size + x;
      if (isBg[idx]) {
        rowL.push(0);
        rowD.push(0);
        continue;
      }
      let norm = Math.max(0, Math.min(1, (pixels[idx].lum - minLum) / span));

      // Gentle outer edge vignette to quiet corner night bokeh while keeping face & hand bright
      if (vignette > 0) {
        const dx = (x / Math.max(1, size - 1) - 0.48) / 0.52;
        const dy = (y / Math.max(1, size - 1) - 0.56) / 0.56;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.62) {
          const t = Math.min(1, (dist - 0.62) / 0.55);
          norm *= 1 - vignette * t * t;
        }
      }

      const maxIdx = Math.max(1, numShades);
      const lightLevel = Math.max(1, Math.min(maxIdx, Math.round((1 - norm) * (maxIdx - 1)) + 1));
      const darkLevel = Math.max(1, Math.min(maxIdx, Math.round(norm * (maxIdx - 1)) + 1));
      rowL.push(lightLevel);
      rowD.push(darkLevel);
    }
    gridLight.push(rowL);
    gridDark.push(rowD);
  }

  return { size, light: gridLight, dark: gridDark };
}
