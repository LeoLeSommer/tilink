import { CRACKS_PARAMS, CRACKS_TEXTURES } from "./params";

export type CrackMasks = {
  coarse: HTMLCanvasElement;
  fine: HTMLCanvasElement;
};

let cache: Promise<CrackMasks> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load ${src}`));
    image.src = src;
  });
}

function prepareMask(image: HTMLImageElement): HTMLCanvasElement {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const sharpCanvas = document.createElement("canvas");
  const glowCanvas = document.createElement("canvas");

  sharpCanvas.width = width;
  sharpCanvas.height = height;
  glowCanvas.width = width;
  glowCanvas.height = height;

  const sharpContext = sharpCanvas.getContext("2d", {
    willReadFrequently: true,
  });
  const glowContext = glowCanvas.getContext("2d", {
    willReadFrequently: true,
  });

  if (!sharpContext || !glowContext) {
    throw new Error("Unable to prepare crack masks");
  }

  sharpContext.drawImage(image, 0, 0);

  const blurRadius = Math.max(
    4,
    Math.round(width * CRACKS_PARAMS.glowBlurRatio),
  );

  glowContext.filter = `blur(${blurRadius}px)`;
  glowContext.drawImage(image, 0, 0);

  const sharp = sharpContext.getImageData(0, 0, width, height).data;
  const glow = glowContext.getImageData(0, 0, width, height).data;
  const combinedCanvas = document.createElement("canvas");
  const combinedContext = combinedCanvas.getContext("2d");

  if (!combinedContext) {
    throw new Error("Unable to combine crack masks");
  }

  combinedCanvas.width = width;
  combinedCanvas.height = height;

  const combined = combinedContext.createImageData(width, height);
  const data = combined.data;

  for (let index = 0; index < data.length; index += 4) {
    const alpha = sharp[index + 3];
    const glowAlpha = glow[index + 3];

    data[index] = alpha;
    data[index + 1] = glowAlpha;
    data[index + 2] = alpha;
    data[index + 3] = 255;
  }

  combinedContext.putImageData(combined, 0, 0);

  return combinedCanvas;
}

export function loadCrackMasks(): Promise<CrackMasks> {
  if (!cache) {
    cache = Promise.all([
      loadImage(CRACKS_TEXTURES.coarse),
      loadImage(CRACKS_TEXTURES.fine),
    ])
      .then(([coarse, fine]) => ({
        coarse: prepareMask(coarse),
        fine: prepareMask(fine),
      }))
      .catch((error: unknown) => {
        cache = null;
        throw error;
      });
  }

  return cache;
}
