import { useState } from 'react';
import styles from './VideoGallery.module.css';

function fmt(s) {
  if (s == null) return '--:--';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return [h, m, sec].map(n => String(n).padStart(2, '0')).join(':');
}

export default function VideoGallery({ videos, currentIndex, setCurrentIndex, reorderVideos }) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);

  if (videos.length === 0) {
    return <div className={styles.empty}>No videos loaded.<br />Press F to load files.</div>;
  }

  return (
    <div className={styles.gallery}>
      <div className={styles.header}>
        <span>Videos</span>
        <span className={styles.count}>{videos.length}</span>
      </div>
      <div className={styles.list}>
        {videos.map((v, idx) => (
          <div
            key={v.id}
            className={`${styles.item} ${idx === currentIndex ? styles.active : ''} ${overIdx === idx ? styles.dragOver : ''}`}
            onClick={() => setCurrentIndex(idx)}
            draggable
            onDragStart={e => { setDragIdx(idx); e.dataTransfer.effectAllowed = 'move'; }}
            onDragOver={e => { e.preventDefault(); setOverIdx(idx); }}
            onDrop={e => { e.preventDefault(); if (dragIdx !== null && dragIdx !== idx) reorderVideos(dragIdx, idx); setDragIdx(null); setOverIdx(null); }}
            onDragEnd={() => { setDragIdx(null); setOverIdx(null); }}
          >
            <div className={styles.thumb}>
              {v.thumbnailData
                ? <img src={v.thumbnailData} alt="" />
                : <div className={styles.thumbPlaceholder}>{idx + 1}</div>}
              {v.inPoint != null && v.outPoint != null && <div className={styles.segBadge}>✓</div>}
            </div>
            <div className={styles.info}>
              <span className={styles.name} title={v.name}>{v.name}</span>
              {v.inPoint != null && v.outPoint != null &&
                <span className={styles.seg}>{fmt(v.inPoint)} – {fmt(v.outPoint)}</span>}
            </div>
            <span className={styles.drag}>⠿</span>
          </div>
        ))}
      </div>
    </div>
  );
}
