import { useRef, useState, useCallback } from 'react';
import { formatTime } from '../utils/videoUtils';
import styles from './PreviewPlayer.module.css';

export default function PreviewPlayer({ videos }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [segIdx, setSegIdx] = useState(0);
  const [curTime, setCurTime] = useState(0);
  const [status, setStatus] = useState('idle');
  const segsRef = useRef([]);

  const segments = videos.filter(v => v.inPoint != null && v.outPoint != null);
  segsRef.current = segments;

  const loadSeg = useCallback((idx) => {
    const s = segsRef.current;
    if (!videoRef.current || idx >= s.length) return;
    videoRef.current.src = s[idx].url;
    videoRef.current.currentTime = s[idx].inPoint;
    setSegIdx(idx);
    setCurTime(s[idx].inPoint);
  }, []);

  const handlePlay = () => {
    if (!videoRef.current || segments.length === 0) return;
    if (status === 'idle' || status === 'ended') {
      loadSeg(0);
      setTimeout(() => { videoRef.current?.play(); setPlaying(true); setStatus('playing'); }, 60);
    } else if (status === 'playing') {
      videoRef.current.pause(); setPlaying(false); setStatus('paused');
    } else {
      videoRef.current.play(); setPlaying(true); setStatus('playing');
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const t = videoRef.current.currentTime;
    setCurTime(t);
    const s = segsRef.current;
    if (s[segIdx] && t >= s[segIdx].outPoint) {
      const next = segIdx + 1;
      if (next < s.length) {
        videoRef.current.pause();
        loadSeg(next);
        setTimeout(() => videoRef.current?.play(), 30);
      } else {
        videoRef.current.pause();
        setPlaying(false); setStatus('ended');
        loadSeg(0);
      }
    }
  };

  const total = segments.reduce((s, v) => s + (v.outPoint - v.inPoint), 0);
  const seg = segments[segIdx];

  return (
    <div className={styles.preview}>
      <div className={styles.header}>
        <span className={styles.title}>Preview</span>
        <span className={styles.info}>
          {segments.length > 0
            ? `${segments.length} clip${segments.length !== 1 ? 's' : ''} · ${formatTime(total)}`
            : 'Set In/Out points to enable preview'}
        </span>
      </div>
      <div className={styles.body}>
        <div className={styles.videoWrap}>
          <video ref={videoRef} className={styles.video} onTimeUpdate={handleTimeUpdate} playsInline />
          {segments.length === 0 && <div className={styles.overlay}>No segments yet</div>}
          {status === 'ended' && <div className={styles.overlay}>Done ↺</div>}
        </div>

        <div className={styles.ctrl}>
          <button
            className={`${styles.playBtn} ${playing ? styles.on : ''}`}
            onClick={handlePlay}
            disabled={segments.length === 0}
          >
            {playing ? '⏸' : '▶'}
          </button>
          <div className={styles.timeInfo}>
            {seg && <span className={styles.segLabel}>{seg.name}</span>}
            <span className={styles.timeTxt}>{formatTime(curTime)}</span>
          </div>
        </div>

        {segments.length > 0 && (
          <div className={styles.segList}>
            {segments.map((s, idx) => (
              <div key={s.id} className={`${styles.segItem} ${idx === segIdx ? styles.on : ''}`}>
                {s.thumbnailData && <img src={s.thumbnailData} alt="" className={styles.segThumb} />}
                <div className={styles.segMeta}>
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
