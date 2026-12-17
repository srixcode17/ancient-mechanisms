/**
 * 2:1 Isometric projection utilities.
 * Logical 2D tile coordinates (tx, ty) <-> Canvas screen coordinates (sx, sy).
 */

export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 600;
export const TILE_W = 64;
export const TILE_H = 32; // Exact 2:1 isometric ratio

export function computeChamberOrigin(cols, rows, wallHeight = 36) {
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;

  // Horizontal span: from (-rows * halfW) to (+cols * halfW)
  const centerOffsetX = ((cols - rows) * halfW) / 2;
  const originX = LOGICAL_WIDTH / 2 - centerOffsetX;

  // Vertical span: from (-wallHeight) to ((cols + rows) * halfH)
  const totalIsoH = (cols + rows) * halfH;
  const originY = (LOGICAL_HEIGHT - totalIsoH + wallHeight) / 2 + 12;

  return { originX, originY };
}

export function tileToScreen(tx, ty, origin) {
  return {
    x: origin.originX + (tx - ty) * (TILE_W / 2),
    y: origin.originY + (tx + ty) * (TILE_H / 2),
  };
}

export function screenToTile(sx, sy, origin) {
  const dx = (sx - origin.originX) / (TILE_W / 2);
  const dy = (sy - origin.originY) / (TILE_H / 2);
  return {
    x: (dx + dy) / 2,
    y: (dy - dx) / 2,
  };
}
