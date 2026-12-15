import sharp from "sharp";

/**
 * Loads avatar.jpg, crops tightly around the face, resizes to 40x40,
 * flood-fills the plain background from border pixels -> shade 0 (empty),
 * and quantizes foreground face/hair/neck pixels into shades 1..7.
 */
export async function buildAvatarGrid(avatarPath, cropCfg = {}, bgThreshold = 24, fit = "cover") {
  const size = 40;
  const img = sharp(avatarPath);
  const meta = await img.metadata();
  const srcW = meta.width ?? 460;
  const srcH = meta.height ?? 460;

  const left = Math.max(0, Math.round((cropCfg.left ?? 0.36) * srcW));
  const top = Math.max(0, Math.round((cropCfg.top ?? 0.15) * srcH));
  const width = Math.min(srcW - left, Math.round((cropCfg.width ?? 0.40) * srcW));
  const height = Math.min(srcH - top, Math.round((cropCfg.height ?? 0.40) * srcH));

  const { data } = await img
    .extract({ left, top, width, height })
    .ensureAlpha()
    .resize(size, size, { fit, background: { r: 0, g: 0, b: 0, alpha: 0 } })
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

  // Stretch foreground luminance percentiles (5%..95%) for sharp facial contrast
  const fgLums = pixels
    .map((p, idx) => (isBg[idx] ? null : p.lum))
    .filter((v) => v !== null)
    .sort((a, b) => a - b);

  const minLum = fgLums[Math.floor(fgLums.length * 0.04)] ?? 20;
  const maxLum = fgLums[Math.floor(fgLums.length * 0.96)] ?? 220;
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
      const norm = Math.max(0, Math.min(1, (pixels[idx].lum - minLum) / span));
      // Light mode: darker pixels (hair/eyes/beard/shirt) -> higher shade index (6..7),
      // skin highlights -> lower shade index (1..3)
      const lightLevel = Math.max(1, Math.min(7, Math.round((1 - norm) * 6) + 1));
      // Dark mode: flipped so bright face highlights glow (6..7) and dark shadows recede (1..3)
      const darkLevel = Math.max(1, Math.min(7, Math.round(norm * 6) + 1));
      rowL.push(lightLevel);
      rowD.push(darkLevel);
    }
    gridLight.push(rowL);
    gridDark.push(rowD);
  }

  return { size, light: gridLight, dark: gridDark };
}
