/**
 * Capture a specific number of evenly-spaced frames from a video element.
 * Returns an array of base64 dataURLs.
 */
export async function captureFrames(videoUrl, count) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.src = videoUrl;
    video.muted = true;
    video.preload = 'auto';

    const frames = [];
    let frameIndex = 0;

    video.addEventListener('loadedmetadata', () => {
      const duration = video.duration;
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 90;
      const ctx = canvas.getContext('2d');

      const seekNext = () => {
        if (frameIndex >= count) {
          resolve(frames);
          return;
        }
        // Divide duration into `count` equal parts, capture at midpoint of each
        const t = (duration / count) * frameIndex + (duration / count) * 0.5;
        video.currentTime = Math.min(t, duration - 0.01);
      };

      video.addEventListener('seeked', () => {
        ctx.drawImage(video, 0, 0, 160, 90);
        frames.push(canvas.toDataURL('image/jpeg', 0.75));
        frameIndex++;
        seekNext();
      });

      seekNext();
    });

    video.addEventListener('error', () => resolve(frames));
  });
}

/**
 * Format seconds to HH:MM:SS
 */
export function formatTime(seconds) {
  if (!isFinite(seconds) || isNaN(seconds)) return '00:00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}
