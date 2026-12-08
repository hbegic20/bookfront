import { describe, expect, it } from 'vitest';
import { addPhotos, fitWithin, isAllowedPhotoType, quotePhotoPath } from './photos';

describe('fitWithin', () => {
  it('shrinks the long edge to the limit and keeps the ratio', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
  });

  it('never enlarges small photos', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe('addPhotos', () => {
  it('keeps at most five photos and reports how many were dropped', () => {
    expect(addPhotos([1, 2, 3], [4, 5, 6, 7])).toEqual({ photos: [1, 2, 3, 4, 5], dropped: 2 });
    expect(addPhotos([1, 2, 3, 4, 5], [6])).toEqual({ photos: [1, 2, 3, 4, 5], dropped: 1 });
  });
});

describe('quotePhotoPath', () => {
  it('puts photos in the tenant folder, as the upload policy requires', () => {
    expect(quotePhotoPath('11111111-1111-4111-8111-111111111111', 'abc', 'image/jpeg')).toBe(
      '11111111-1111-4111-8111-111111111111/abc.jpg',
    );
    expect(quotePhotoPath('t', 'abc', 'image/heic')).toBe('t/abc.heic');
  });

  it('accepts only the types the bucket allows', () => {
    expect(isAllowedPhotoType('image/heic')).toBe(true);
    expect(isAllowedPhotoType('image/gif')).toBe(false);
  });
});
