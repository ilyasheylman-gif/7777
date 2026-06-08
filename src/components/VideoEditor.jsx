import { useRef, useState, useEffect, useCallback } from 'react';
import { formatTime, captureFrames } from '../utils/videoUtils';
import styles from './VideoEditor.module.css';

export default function VideoEditor({
  videos,
  currentIndex,
  setCurrentIndex,
  currentVideo,
  snapshotCount,
  setSnapshotCount,
  updateVideo,
  removeVideo,
  onTimeUpdate,
}) {
  const videoRef = useRef(null);
  const sliderRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const isDraggingRef = useRef(false);

  // Load video when currentVideo changes
  useEffect(() => {
    if (!videoRef.current || !currentVideo) return;
    videoRef.current.src = currentVideo.url;
    videoRef.current.load();
    setCurrentTime(0);
  }, [currentVideo?.id]);

  // Generate snapshots when video loads or snapshotCount changes
  const generateSnapshots = useCallback(async () => {
    if (!currentVideo) return;
    setIsGenerating(true);
    const frames = await captureFrames(currentVideo.url, 10); // always capture 10
    const thumb = frames[1] || frames[0] || null; // second frame as thumbnail
    updateVideo(currentVideo.id, { snapshots: frames, thumbnailData: thumb });
    setIsGenerating(false);
  }, [currentVideo?.id, updateVideo]);

  useEffect(() => {
    if (currentVideo && (!currentVideo.snapshots || currentVideo.snapshots.length === 0)) {
      generateSnapshots();
    }
  }, [currentVideo?.id]);

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    const d = videoRef.current.duration;
    setDuration(d);
    updateVideo(currentVideo.id, { duration: d });
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const t = videoRef.current.currentTime;
      if (!isDraggingRef.current) setCurrentTime(t);
      onTimeUpdate?.(t);
    }
  };

  const seekTo = useCallback((ratio) => {
    if (!videoRef.current || !duration) return;
    const t = Math.max(0, Math.min(ratio * duration, duration));
    videoRef.current.currentTime = t;
    setCurrentTime(t);
  }, [duration]);

  // Slider interaction
  const getSliderRatio = (e) => {
    const rect = sliderRef.current.getBoundingClientRect();
    return Math.max(0, Math.min((e.clientX - rect.left) / rect.width, 1));
  };

  const handleSliderMouseDown = (e) => {
    isDraggingRef.current = true;
    seekTo(getSliderRatio(e));
    const onMove = (e2) => { if (isDraggingRef.current) seekTo(getSliderRatio(e2)); };
    const onUp = () => { isDraggingRef.current = false; document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const handleSliderClick = (e) => {
    if (!isDraggingRef.current) seekTo(getSliderRatio(e));
  };

  // Snapshot click
  const handleSnapshotClick = (idx) => {
    if (!currentVideo?.snapshots || !duration) return;
    const t = (duration / 10) * idx + (duration / 10) * 0.5;
    seekTo(t / duration);
  };

  const progress = duration ? currentTime / duration : 0;
  const inRatio = currentVideo?.inPoint != null ? currentVideo.inPoint / (currentVideo.duration || duration || 1) : null;
  const outRatio = currentVideo?.outPoint != null ? currentVideo.outPoint / (currentVideo.duration || duration || 1) : null;

  // Visible snapshots based on count
  const visibleSnapshots = (() => {
    const snaps = currentVideo?.snapshots || [];
    if (snaps.length === 0) return Array(snapshotCount).fill(null);
    // pick evenly from 10 frames
    const result = [];
    for (let i = 0; i < snapshotCount; i++) {
      const idx = Math.round((i / (snapshotCount - 1)) * (snaps.length - 1));
      result.push({ frame: snaps[idx] || null, srcIdx: idx });
    }
    return result;
  })();

  if (!currentVideo) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>▶</div>
        <p>Press <kbd>F</kbd> to load video files</p>
      </div>
    );
  }

  return (
    <div className={styles.editor}>
      {/* Nav bar */}
      <div className={styles.navBar}>
        <button
          className={styles.navBtn}
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex(i => i - 1)}
          title="Previous video"
        >&lt;</button>

        <div className={styles.meta}>
          <span className={styles.counter}>{currentIndex + 1} / {videos.length}</span>
          <span className={styles.filename}>{currentVideo.name}</span>
          <span className={styles.time}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        <button
          className={styles.navBtn}
          disabled={currentIndex === videos.length - 1}
          onClick={() => setCurrentIndex(i => i + 1)}
          title="Next video"
        >&gt;</button>
      </div>

      {/* Video area */}
      <div className={styles.videoWrapper}>
        <video
          ref={videoRef}
          className={styles.video}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => {}}
          controls={false}
          onClick={() => videoRef.current?.paused ? videoRef.current?.play() : videoRef.current?.pause()}
        />
        {/* In/Out overlays */}
        {inRatio != null && outRatio != null && (
          <>
            <div className={styles.dimLeft} style={{ width: `${inRatio * 100}%` }} />
            <div className={styles.dimRight} style={{ width: `${(1 - outRatio) * 100}%` }} />
          </>
        )}
      </div>

      {/* Seek slider */}
      <div className={styles.sliderArea}
        ref={sliderRef}
        onMouseDown={handleSliderMouseDown}
        onClick={handleSliderClick}
      >
        <div className={styles.track}>
          {/* Selected region highlight */}
          {inRatio != null && outRatio != null && (
            <div
              className={styles.selectedRegion}
              style={{
                left: `${inRatio * 100}%`,
                width: `${(outRatio - inRatio) * 100}%`
              }}
            />
          )}
          {/* In point marker */}
          {inRatio != null && (
            <div className={styles.inMarker} style={{ left: `${inRatio * 100}%` }} />
          )}
          {/* Out point marker */}
          {outRatio != null && (
            <div className={styles.outMarker} style={{ left: `${outRatio * 100}%` }} />
          )}
          {/* Current bar */}
          <div className={styles.currentBar} style={{ left: `${progress * 100}%` }} />
        </div>
      </div>

      {/* Snapshots */}
      <div className={styles.snapshotHeader}>
        <span>Snapshots</span>
        <select
          value={snapshotCount}
          onChange={e => setSnapshotCount(Number(e.target.value))}
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={15}>15</option>
        </select>
        {isGenerating && <span className={styles.generating}>Generating...</span>}
      </div>
      <div className={styles.snapshots}>
        {visibleSnapshots.map((item, i) => (
          <div
            key={i}
            className={styles.snapshot}
            onClick={() => handleSnapshotClick(item?.srcIdx ?? i)}
          >
            {item?.frame
              ? <img src={item.frame} alt={`Frame ${i + 1}`} />
              : <div className={styles.snapshotPlaceholder}>{i + 1}</div>
            }
            <span className={styles.snapshotLabel}>
              {formatTime((duration / 10) * (item?.srcIdx ?? i) + (duration / 10) * 0.5)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
