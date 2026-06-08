import { useRef, useState } from 'react';
import styles from './VideoGallery.module.css';

export default function VideoGallery({ videos, currentIndex, setCurrentIndex, removeVideo, reorderVideos }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const handleDragStart = (e, idx) => {
    setDragIndex(idx);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(idx);
  };

  const handleDrop = (e, idx) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== idx) {
      reorderVideos(dragIndex, idx);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  if (videos.length === 0) {
    return (
      <div className={styles.empty}>
        <span>No videos loaded</span>
      </div>
    );
  }

  return (
    <div className={styles.gallery}>
      <div className={styles.header}>
        <span>Registered Videos</span>
        <span className={styles.count}>{videos.length}</span>
      </div>
      <div className={styles.list}>
        {videos.map((video, idx) => (
          <div
            key={video.id}
            className={`${styles.item} ${idx === currentIndex ? styles.active : ''} ${dragOverIndex === idx ? styles.dragOver : ''}`}
            onClick={() => setCurrentIndex(idx)}
            draggable
            onDragStart={e => handleDragStart(e, idx)}
            onDragOver={e => handleDragOver(e, idx)}
            onDrop={e => handleDrop(e, idx)}
            onDragEnd={handleDragEnd}
          >
            <div className={styles.thumb}>
              {video.thumbnailData
                ? <img src={video.thumbnailData} alt={video.name} />
                : <div className={styles.thumbPlaceholder}>
                    <span>{idx + 1}</span>
                  </div>
              }
              {video.inPoint != null && video.outPoint != null && (
                <div className={styles.segmentBadge}>✂</div>
              )}
            </div>
            <div className={styles.info}>
              <span className={styles.name} title={video.name}>{video.name}</span>
              {video.inPoint != null && video.outPoint != null && (
                <span className={styles.segment}>
                  {formatTime(video.inPoint)} – {formatTime(video.outPoint)}
                </span>
              )}
            </div>
            <div className={styles.dragHandle}>⣿</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatTime(s) {
  if (!s && s !== 0) return '--:--';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return [h, m, sec].map(n => String(n).padStart(2, '0')).join(':');
}
