const maxImageSizePx = 720;
const backgroundDistanceThreshold = 72;
const trimPaddingPx = 8;

type Rgba = {
  red: number;
  green: number;
  blue: number;
  alpha: number;
};

const loadImage = (dataUrl: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load image."));
    image.src = dataUrl;
  });

const getPixel = (data: Uint8ClampedArray, width: number, x: number, y: number): Rgba => {
  const index = (y * width + x) * 4;
  return {
    red: data[index],
    green: data[index + 1],
    blue: data[index + 2],
    alpha: data[index + 3]
  };
};

const colorDistance = (first: Rgba, second: Rgba): number => {
  const red = first.red - second.red;
  const green = first.green - second.green;
  const blue = first.blue - second.blue;
  return Math.sqrt(red * red + green * green + blue * blue);
};

const isBackgroundLike = (pixel: Rgba, samples: Rgba[]): boolean => {
  if (pixel.alpha < 12) {
    return true;
  }

  return samples.some(
    (sample) =>
      sample.alpha > 12 && colorDistance(pixel, sample) <= backgroundDistanceThreshold
  );
};

const createCanvas = (width: number, height: number): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const drawScaledImage = async (dataUrl: string): Promise<HTMLCanvasElement> => {
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, maxImageSizePx / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not available.");
  }

  context.drawImage(image, 0, 0, width, height);
  return canvas;
};

const floodFillBackground = (
  imageData: ImageData,
  width: number,
  height: number,
  samples: Rgba[]
): Uint8Array => {
  const backgroundMask = new Uint8Array(width * height);
  const queue: number[] = [];

  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) {
      return;
    }

    const pixelIndex = y * width + x;
    if (backgroundMask[pixelIndex]) {
      return;
    }

    const pixel = getPixel(imageData.data, width, x, y);
    if (!isBackgroundLike(pixel, samples)) {
      return;
    }

    backgroundMask[pixelIndex] = 1;
    queue.push(pixelIndex);
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }

  for (let y = 0; y < height; y += 1) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (queue.length > 0) {
    const pixelIndex = queue.shift() ?? 0;
    const x = pixelIndex % width;
    const y = Math.floor(pixelIndex / width);

    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  return backgroundMask;
};

const trimTransparentPixels = (canvas: HTMLCanvasElement): HTMLCanvasElement => {
  const context = canvas.getContext("2d");
  if (!context) {
    return canvas;
  }

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  let minX = canvas.width;
  let minY = canvas.height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const alpha = imageData.data[(y * canvas.width + x) * 4 + 3];
      if (alpha <= 8) {
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < minX || maxY < minY) {
    return canvas;
  }

  const cropX = Math.max(0, minX - trimPaddingPx);
  const cropY = Math.max(0, minY - trimPaddingPx);
  const cropWidth = Math.min(canvas.width - cropX, maxX - minX + 1 + trimPaddingPx * 2);
  const cropHeight = Math.min(canvas.height - cropY, maxY - minY + 1 + trimPaddingPx * 2);
  const croppedCanvas = createCanvas(cropWidth, cropHeight);
  const croppedContext = croppedCanvas.getContext("2d");

  croppedContext?.drawImage(
    canvas,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    cropWidth,
    cropHeight
  );

  return croppedCanvas;
};

export const removeImageBackground = async (dataUrl: string): Promise<string> => {
  const canvas = await drawScaledImage(dataUrl);
  const context = canvas.getContext("2d");

  if (!context) {
    return dataUrl;
  }

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const samples = [
    getPixel(imageData.data, canvas.width, 0, 0),
    getPixel(imageData.data, canvas.width, canvas.width - 1, 0),
    getPixel(imageData.data, canvas.width, 0, canvas.height - 1),
    getPixel(imageData.data, canvas.width, canvas.width - 1, canvas.height - 1),
    getPixel(imageData.data, canvas.width, Math.floor(canvas.width / 2), 0),
    getPixel(imageData.data, canvas.width, Math.floor(canvas.width / 2), canvas.height - 1)
  ];
  const backgroundMask = floodFillBackground(imageData, canvas.width, canvas.height, samples);

  for (let index = 0; index < backgroundMask.length; index += 1) {
    if (backgroundMask[index]) {
      imageData.data[index * 4 + 3] = 0;
    }
  }

  context.putImageData(imageData, 0, 0);
  return trimTransparentPixels(canvas).toDataURL("image/png");
};
