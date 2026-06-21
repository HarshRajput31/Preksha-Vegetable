import { describe, expect, it } from 'vitest';
import { AUDIO_EXT, AUDIO_MIME, IMAGE_EXT, IMAGE_MIME } from './upload.middleware';

describe('upload allowlists', () => {
  it('accepts the required image types', () => {
    expect(IMAGE_EXT).toEqual(expect.arrayContaining(['.jpg', '.jpeg', '.png', '.webp']));
    expect(IMAGE_MIME).toContain('image/webp');
  });

  it('accepts the required audio types', () => {
    expect(AUDIO_EXT).toEqual(expect.arrayContaining(['.mp3', '.wav', '.m4a']));
    expect(AUDIO_MIME).toContain('audio/mpeg');
  });

  it('rejects disallowed extensions', () => {
    expect(IMAGE_EXT).not.toContain('.gif');
    expect(AUDIO_EXT).not.toContain('.ogg');
  });
});
