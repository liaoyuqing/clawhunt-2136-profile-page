import { describe, expect, it } from 'vitest';
import { AVATAR_SIZE, squareRect } from '../miniprogram/utils/media';

describe('头像 1:1 裁剪几何', () => {
  it('横图取短边并水平居中', () => {
    expect(squareRect(1200, 800)).toEqual({ x: 200, y: 0, size: 800 });
  });

  it('竖图取短边并垂直居中', () => {
    expect(squareRect(600, 900)).toEqual({ x: 0, y: 150, size: 600 });
  });

  it('正方形原样返回', () => {
    expect(squareRect(500, 500)).toEqual({ x: 0, y: 0, size: 500 });
  });

  it('奇数差向下取整，输出宽高相等', () => {
    const rect = squareRect(1001, 800);
    expect(rect.size).toBe(800);
    expect(rect.x).toBe(100);
  });

  it('导出尺寸固定 320×320', () => {
    expect(AVATAR_SIZE).toBe(320);
  });

  it('零尺寸不产生负数', () => {
    expect(squareRect(0, 0)).toEqual({ x: 0, y: 0, size: 0 });
  });
});
