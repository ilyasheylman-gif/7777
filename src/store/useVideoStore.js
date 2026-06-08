import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'cheonan_video_manager';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { videos: [], snapshotCount: 10, order: [] };
    return JSON.parse(raw);
  } catch {
    return { videos: [], snapshotCount: 10, order: [] };
  }
}

function saveToStorage(data) {
  try {
    // We can't store blobs, so we save only metadata
    const toSave = {
      snapshotCount: data.snapshotCount,
      order: data.order,
      videos: data.videos.map(v => ({
        id: v.id,
        name: v.name,
        inPoint: v.inPoint,
        outPoint: v.outPoint,
        duration: v.duration,
        thumbnailData: v.thumbnailData || null,
      })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (e) {
    console.warn('Could not save to localStorage', e);
  }
}

export function useVideoStore() {
  const [videos, setVideos] = useState([]); // { id, name, url, inPoint, outPoint, duration, snapshots, thumbnailData }
  const [currentIndex, setCurrentIndex] = useState(0);
  const [snapshotCount, setSnapshotCount] = useState(10);
  const [order, setOrder] = useState([]); // array of video ids in display order

  // On mount, restore metadata from localStorage
  useEffect(() => {
    const saved = loadFromStorage();
    if (saved.snapshotCount) setSnapshotCount(saved.snapshotCount);
    // Videos themselves can't be restored (blobs), but we restore the settings structure
    // If page is freshly opened, no videos will be present until user loads them
  }, []);

  const persist = useCallback((vids, sc, ord) => {
    saveToStorage({ videos: vids, snapshotCount: sc, order: ord });
  }, []);

  const addVideos = useCallback((files) => {
    const newVideos = Array.from(files).map(file => ({
      id: `${file.name}_${Date.now()}_${Math.random()}`,
      name: file.name,
      url: URL.createObjectURL(file),
      file,
      inPoint: null,
      outPoint: null,
      duration: 0,
      snapshots: [],
      thumbnailData: null,
    }));

    setVideos(prev => {
      const updated = [...prev, ...newVideos];
      const newOrder = updated.map(v => v.id);
      setOrder(newOrder);
      persist(updated, snapshotCount, newOrder);
      return updated;
    });
    setCurrentIndex(prev => {
      // If first batch, stay at 0; otherwise stay where we are
      return prev;
    });
  }, [snapshotCount, persist]);

  const removeVideo = useCallback((index) => {
    setVideos(prev => {
      const updated = prev.filter((_, i) => i !== index);
      const newOrder = updated.map(v => v.id);
      setOrder(newOrder);
      persist(updated, snapshotCount, newOrder);
      setCurrentIndex(ci => {
        if (updated.length === 0) return 0;
        if (ci >= updated.length) return updated.length - 1;
        return ci;
      });
      return updated;
    });
  }, [snapshotCount, persist]);

  const updateVideo = useCallback((id, patch) => {
    setVideos(prev => {
      const updated = prev.map(v => v.id === id ? { ...v, ...patch } : v);
      persist(updated, snapshotCount, order);
      return updated;
    });
  }, [snapshotCount, order, persist]);

  const setSnapshotCountAndPersist = useCallback((count) => {
    setSnapshotCount(count);
    persist(videos, count, order);
  }, [videos, order, persist]);

  const reorderVideos = useCallback((fromIndex, toIndex) => {
    setVideos(prev => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      const newOrder = updated.map(v => v.id);
      setOrder(newOrder);
      persist(updated, snapshotCount, newOrder);
      return updated;
    });
    setCurrentIndex(toIndex);
  }, [snapshotCount, persist]);

  const currentVideo = videos[currentIndex] || null;

  return {
    videos,
    currentIndex,
    setCurrentIndex,
    currentVideo,
    snapshotCount,
    setSnapshotCount: setSnapshotCountAndPersist,
    addVideos,
    removeVideo,
    updateVideo,
    reorderVideos,
    order,
  };
}
