/**
 * Avatar pipeline: choose one image, crop the centred square (1:1), export 320x320, then upload.
 * The geometry is a pure function so the 1:1 rule is unit tested without the simulator.
 */

export interface SquareRect {
  x: number;
  y: number;
  size: number;
}

export const AVATAR_SIZE = 320;

export function squareRect(width: number, height: number): SquareRect {
  const safeWidth = Math.max(0, Math.floor(width));
  const safeHeight = Math.max(0, Math.floor(height));
  const size = Math.min(safeWidth, safeHeight);
  return {
    x: Math.floor((safeWidth - size) / 2),
    y: Math.floor((safeHeight - size) / 2),
    size,
  };
}

function chooseImage(): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success(res) {
        const file = res.tempFiles && res.tempFiles[0];
        if (file && file.tempFilePath) resolve(file.tempFilePath);
        else reject(new Error('未选择图片'));
      },
      fail(error) {
        reject(new Error(error.errMsg || '选择图片失败'));
      },
    });
  });
}

function readImage(src: string): Promise<WechatMiniprogram.GetImageInfoSuccessCallbackResult> {
  return new Promise((resolve, reject) => {
    wx.getImageInfo({
      src,
      success: resolve,
      fail(error) {
        reject(new Error(error.errMsg || '读取图片失败'));
      },
    });
  });
}

function exportSquare(canvas: WechatMiniprogram.OffscreenCanvas, rect: SquareRect): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas: canvas as unknown as WechatMiniprogram.Canvas,
      x: rect.x,
      y: rect.y,
      width: rect.size,
      height: rect.size,
      destWidth: AVATAR_SIZE,
      destHeight: AVATAR_SIZE,
      fileType: 'jpg',
      quality: 0.9,
      success(res) {
        resolve(res.tempFilePath);
      },
      fail(error) {
        reject(new Error(error.errMsg || '裁剪失败'));
      },
    });
  });
}

/**
 * Returns a 1:1 temp file path. If the offscreen canvas is unavailable the original
 * file path is returned so the user flow still works; the returned object says which path was taken.
 */
export async function chooseSquareAvatar(): Promise<{ path: string; cropped: boolean }> {
  const src = await chooseImage();
  const info = await readImage(src);
  const rect = squareRect(info.width, info.height);
  if (typeof wx.createOffscreenCanvas !== 'function') {
    return { path: src, cropped: false };
  }
  const canvas = wx.createOffscreenCanvas({ type: '2d', width: AVATAR_SIZE, height: AVATAR_SIZE });
  const ctx = canvas.getContext('2d');
  if (!ctx) return { path: src, cropped: false };
  const image = canvas.createImage();
  const loaded = await new Promise<boolean>((resolve) => {
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = info.path || src;
  });
  if (!loaded) return { path: src, cropped: false };
  ctx.drawImage(image, rect.x, rect.y, rect.size, rect.size, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  const path = await exportSquare(canvas, { x: 0, y: 0, size: AVATAR_SIZE });
  return { path, cropped: true };
}
