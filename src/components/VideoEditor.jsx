import { useRef, useState, useEffect, useCallback } from 'react';
import { formatTime, captureFrames } from '../utils/videoUtils';
import styles from './VideoEditor.module.css';

export default function VideoEditor({
  videos, currentIndex, setCurrentIndex, currentVideo,
  snapshotCount, setSnapshotCount, updateVideo, removeVideo, onTimeUpdate,
}) {
  const videoRef = useRef(null);
  const sliderRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const isDragging = useRef(false);

  useEffect(() => {
    if (!videoRef.current || !currentVideo) return;
    videoRef.current.src = currentVideo.url;
    videoRef.current.load();
    setCurrentTime(0);
  }, [currentVideo?.id]);

  const generateSnapshots = useCallback(async () => {
    if (!currentVideo) return;
    setIsGenerating(true);
    const frames = await captureFrames(currentVideo.url, 10);
    updateVideo(currentVideo.id, { snapshots: frames, thumbnailData: frames[1] || frames[0] || null });
    setIsGenerating(false);
  }, [currentVideo?.id, updateVideo]);

  useEffect(() => {
    if (currentVideo && (!currentVideo.snapshots || currentVideo.snapshots.length === 0)) {
      generateSnapshots();
    }
  }, [currentVideo?.id]);

  const handleMeta = () => {
    if (!videoRef.current) return;
    const d = videoRef.current.duration;
    setDuration(d);
    updateVideo(currentVideo.id, { duration: d });
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const t = videoRef.current.currentTime;
      if (!isDragging.current) setCurrentTime(t);
      onTimeUpdate?.(t);
    }
  };

  const seekTo = useCallback((ratio) => {
    if (!videoRef.current || !duration) return;
    const t = Math.max(0, Math.min(ratio * duration, duration));
    videoRef.current.currentTime = t;
    setCurrentTime(t);
    onTimeUpdate?.(t);
  }, [duration]);

  const getRatio = (e) => {
    const r = sliderRef.current.getBoundingClientRect();
    return Math.max(0, Math.min((e.clientX - r.left) / r.width, 1));
  };

  const handleSliderDown = (e) => {
    isDragging.current = true;
    seekTo(getRatio(e));
    const mv = (e2) => { if (isDragging.current) seekTo(getRatio(e2)); };
    const up = () => { isDragging.current = false; document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
    document.addEventListener('mousemove', mv);
    document.addEventListener('mouseup', up);
  };

  const progress = duration ? currentTime / duration : 0;
  const dur = currentVideo?.duration || duration || 1;
  const inR = currentVideo?.inPoint != null ? currentVideo.inPoint / dur : null;
  const outR = currentVideo?.outPoint != null ? currentVideo.outPoint / dur : null;

  const visSnaps = (() => {
    const snaps = currentVideo?.snapshots || [];
    if (snaps.length === 0) return Array(snapshotCount).fill(null);
    const res = [];
    for (let i = 0; i < snapshotCount; i++) {
      const idx = snapshotCount === 1 ? 0 : Math.round((i / (snapshotCount - 1)) * (snaps.length - 1));
      res.push({ frame: snaps[idx] || null, srcIdx: idx });
    }
    return res;
  })();

  if (!currentVideo) {
    return (
      <div className={styles.empty}>
        <div>No video loaded</div>
        <div>Press <kbd>F</kbd> to open files</div>
      </div>
    );
  }

  return (
    <div className={styles.editor}>
      {/* Nav */}
      <div className={styles.nav}>
        <button className={styles.navBtn} disabled={currentIndex === 0}
          onClick={() => setCurrentIndex(i => i - 1)}>‹</button>
        <div className={styles.meta}>
          <span className={styles.counter}>{currentIndex + 1} / {videos.length}</span>
          <span className={styles.filename}>{currentVideo.name}</span>
          <span className={styles.time}>{formatTime(currentTime)} / {formatTime(duration)}</span>
        </div>
        <button className={styles.navBtn} disabled={currentIndex === videos.length - 1}
          onClick={() => setCurrentIndex(i => i + 1)}>›</button>
      </div>

      {/* Video */}
      <div className={styles.videoWrap}>
        <video ref={videoRef} className={styles.video}
          onLoadedMetadata={handleMeta} onTimeUpdate={handleTimeUpdate}
          onClick={() => videoRef.current?.paused ? videoRef.current?.play() : videoRef.current?.pause()} />
        {inR != null && outR != null && <>
          <div className={styles.dimL} style={{ width: `${inR * 100}%` }} />
          <div className={styles.dimR} style={{ width: `${(1 - outR) * 100}%` }} />
        </>}
      </div>

      {/* Slider */}
      <div className={styles.sliderWrap} ref={sliderRef} onMouseDown={handleSliderDown}>
        <div className={styles.track}>
          {inR != null && outR != null &&
            <div className={styles.selRegion} style={{ left: `${inR * 100}%`, width: `${(outR - inR) * 100}%` }} />}
          {inR != null && <div className={styles.inMark} style={{ left: `${inR * 100}%` }} />}
          {outR != null && <div className={styles.outMark} style={{ left: `${outR * 100}%` }} />}
          <div className={styles.curBar} style={{ left: `${progress * 100}%` }} />
        </div>
      </div>

      {/* Snapshots */}
      <div className={styles.snapHead}>
        <span>Frames</span>
        <select value={snapshotCount} onChange={e => setSnapshotCount(Number(e.target.value))}>
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={15}>15</option>
        </select>
        {isGenerating && <span className={styles.gen}>Generating…</span>}
      </div>
      <div className={styles.snaps}>
        {visSnaps.map((item, i) => {
          const t = (dur / 10) * (item?.srcIdx ?? i) + (dur / 10) * 0.5;
          return (
            <div key={i} className={styles.snap} onClick={() => seekTo(t / dur)}>
              {item?.frame
                ? <img src={item.frame} alt={`f${i}`} />
                : <div className={styles.snapPh}>{i + 1}</div>}
              <span className={styles.snapLabel}>{formatTime(t)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
