import { useRef, useState, useEffect, useCallback } from 'react';
import { formatTime } from '../utils/videoUtils';
import styles from './PreviewPlayer.module.css';

export default function PreviewPlayer({ videos }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSegmentIdx, setCurrentSegmentIdx] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | playing | paused | ended
  const segmentsRef = useRef([]);

  const segments = videos.filter(v => v.inPoint != null && v.outPoint != null);
  segmentsRef.current = segments;

  const loadSegment = useCallback((idx) => {
    const segs = segmentsRef.current;
    if (!videoRef.current || idx >= segs.length) return;
    const seg = segs[idx];
    videoRef.current.src = seg.url;
    videoRef.current.currentTime = seg.inPoint;
    setCurrentSegmentIdx(idx);
    setCurrentTime(seg.inPoint);
  }, []);

  useEffect(() => {
    if (segments.length > 0) {
      loadSegment(0);
      setStatus('idle');
      setIsPlaying(false);
    }
  }, [segments.map(s => s.id + s.inPoint + s.outPoint).join(',')]);

  const handlePlayPause = () => {
    if (!videoRef.current || segments.length === 0) return;
    if (status === 'idle' || status === 'ended') {
      loadSegment(0);
      setCurrentSegmentIdx(0);
      setTimeout(() => {
        videoRef.current?.play();
        setIsPlaying(true);
        setStatus('playing');
      }, 50);
    } else if (status === 'playing') {
      videoRef.current.pause();
      setIsPlaying(false);
      setStatus('paused');
    } else if (status === 'paused') {
      videoRef.current.play();
      setIsPlaying(true);
      setStatus('playing');
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const t = videoRef.current.currentTime;
    setCurrentTime(t);
    const segs = segmentsRef.current;
    if (segs[currentSegmentIdx] && t >= segs[currentSegmentIdx].outPoint) {
      // Move to next segment
      const nextIdx = currentSegmentIdx + 1;
      if (nextIdx < segs.length) {
        videoRef.current.pause();
        loadSegment(nextIdx);
        setTimeout(() => videoRef.current?.play(), 30);
      } else {
        // Done
        videoRef.current.pause();
        setIsPlaying(false);
        setStatus('ended');
        loadSegment(0);
      }
    }
  };

  const totalDuration = segments.reduce((sum, s) => sum + (s.outPoint - s.inPoint), 0);
  const seg = segments[currentSegmentIdx];

  return (
    <div className={styles.preview}>
      <div className={styles.header}>
        <span className={styles.title}>Preview</span>
        <span className={styles.segInfo}>
          {segments.length > 0
            ? `${segments.length} segment${segments.length !== 1 ? 's' : ''} · ${formatTime(totalDuration)} total`
            : 'No segments — set In/Out points to build preview'
          }
        </span>
      </div>

      <div className={styles.body}>
        <div className={styles.videoWrapper}>
          <video
            ref={videoRef}
            className={styles.video}
            onTimeUpdate={handleTimeUpdate}
            muted={false}
            playsInline
          />
          {segments.length === 0 && (
            <div className={styles.overlay}>
              <span>Set In/Out points on videos to enable preview</span>
            </div>
          )}
          {status === 'ended' && (
            <div className={styles.overlay}>
              <span>▶ All segments played</span>
            </div>
          )}
        </div>

        <div className={styles.controls}>
          <button
            className={`${styles.playBtn} ${isPlaying ? styles.playing : ''}`}
            onClick={handlePlayPause}
            disabled={segments.length === 0}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <div className={styles.progress}>
            {seg && (
              <span className={styles.segLabel}>
                Seg {currentSegmentIdx + 1}/{segments.length}: {seg.name}
              </span>
            )}
            <span className={styles.timeDisplay}>
              {formatTime(currentTime)} {seg ? `/ ${formatTime(seg.outPoint)}` : ''}
            </span>
          </div>
        </div>

        {/* Segment list */}
        {segments.length > 0 && (
          <div className={styles.segList}>
            {segments.map((s, idx) => (
              <div
                key={s.id}
                className={`${styles.segItem} ${idx === currentSegmentIdx ? styles.segActive : ''}`}
              >
                {s.thumbnailData && <img src={s.thumbnailData} alt="" className={styles.segThumb} />}
                <div className={styles.segInfo2}>
                  <span>{s.name}</span>
                  <span>{formatTime(s.inPoint)} → {formatTime(s.outPoint)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
