export interface CoverLoupeParams {
  containerWidth: number;
  containerHeight: number;
  naturalWidth?: number;
  naturalHeight?: number;
  cursorXPercent: number;
  cursorYPercent: number;
  lensSize: number;
  zoom: number;
}

export interface CoverLoupeStyle {
  backgroundSize: string;
  backgroundPosition: string;
}

/**
 * Computes exact CSS backgroundSize & backgroundPosition for a circular optical
 * loupe layered over an `object-cover object-center` image.
 *
 * Unlike percentage-based `background-size` (which scales relative to the lens
 * diameter and causes zoom-out when the lens is smaller than the image), this
 * scales relative to the actual rendered cover image dimensions in pixels.
 */
export function computeCoverLoupeStyle({
  containerWidth,
  containerHeight,
  naturalWidth = 0,
  naturalHeight = 0,
  cursorXPercent,
  cursorYPercent,
  lensSize,
  zoom,
}: CoverLoupeParams): CoverLoupeStyle {
  const safeW = containerWidth > 0 ? containerWidth : lensSize;
  const safeH = containerHeight > 0 ? containerHeight : lensSize;
  const natW = naturalWidth > 0 ? naturalWidth : safeW;
  const natH = naturalHeight > 0 ? naturalHeight : safeH;

  const scaleCover = Math.max(safeW / natW, safeH / natH);
  const renderedW = natW * scaleCover;
  const renderedH = natH * scaleCover;

  const offsetX = (safeW - renderedW) / 2;
  const offsetY = (safeH - renderedH) / 2;

  const cursorPxX = (cursorXPercent / 100) * safeW;
  const cursorPxY = (cursorYPercent / 100) * safeH;

  const pointOnImgX = cursorPxX - offsetX;
  const pointOnImgY = cursorPxY - offsetY;

  const bgWidth = renderedW * zoom;
  const bgHeight = renderedH * zoom;

  const bgPosX = lensSize / 2 - pointOnImgX * zoom;
  const bgPosY = lensSize / 2 - pointOnImgY * zoom;

  return {
    backgroundSize: `${bgWidth.toFixed(2)}px ${bgHeight.toFixed(2)}px`,
    backgroundPosition: `${bgPosX.toFixed(2)}px ${bgPosY.toFixed(2)}px`,
  };
}
