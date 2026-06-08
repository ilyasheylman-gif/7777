import { useRef, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import VideoEditor from './components/VideoEditor';
import VideoGallery from './components/VideoGallery';
import PreviewPlayer from './components/PreviewPlayer';
import { useVideoStore } from './store/useVideoStore';
import styles from './App.module.css';

export default function App() {
  const fileInputRef = useRef(null);
  const store = useVideoStore();
  const {
    videos,
    currentIndex,
    setCurrentIndex,
    currentVideo,
    snapshotCount,
    setSnapshotCount,
    addVideos,
    removeVideo,
    updateVideo,
    reorderVideos,
  } = store;

  // Get current time from editor ref
  const editorCurrentTimeRef = useRef(0);

  const handleFileChange = useCallback((e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      addVideos(files);
      setCurrentIndex(prev => {
        // if first load, stay at 0; else set to newly added first
        return videos.length === 0 ? 0 : videos.length;
      });
    }
    e.target.value = '';
  }, [addVideos, videos.length, setCurrentIndex]);

  const handleKeyDown = useCallback((e) => {
    // Ignore if focus is on an input/select
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

    const key = e.key.toLowerCase();

    if (key === 'f') {
      e.preventDefault();
      fileInputRef.current?.click();
      return;
    }

    if (!currentVideo) return;

    if (key === 'i') {
      e.preventDefault();
      const t = editorCurrentTimeRef.current;
      const out = currentVideo.outPoint;
      // In point can't be after out point
      if (out != null && t >= out) return;
      updateVideo(currentVideo.id, { inPoint: t });
    }

    if (key === 'o') {
      e.preventDefault();
      const t = editorCurrentTimeRef.current;
      const inP = currentVideo.inPoint;
      // Out point can't be before in point
      if (inP != null && t <= inP) return;
      updateVideo(currentVideo.id, { outPoint: t });
    }

    if (key === 'r') {
      e.preventDefault();
      updateVideo(currentVideo.id, { inPoint: null, outPoint: null });
    }

    if (key === 'd') {
      e.preventDefault();
      removeVideo(currentIndex);
    }
  }, [currentVideo, currentIndex, updateVideo, removeVideo]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className={styles.app}>
      <Header />

      <main className={styles.main}>
        <div className={styles.layout}>
          {/* Left sidebar: gallery */}
          <aside className={styles.sidebar}>
            <VideoGallery
              videos={videos}
              currentIndex={currentIndex}
              setCurrentIndex={setCurrentIndex}
              removeVideo={removeVideo}
              reorderVideos={reorderVideos}
            />
          </aside>

          {/* Center: editor */}
          <section className={styles.center}>
            <VideoEditor
              videos={videos}
              currentIndex={currentIndex}
              setCurrentIndex={setCurrentIndex}
              currentVideo={currentVideo}
              snapshotCount={snapshotCount}
              setSnapshotCount={setSnapshotCount}
              updateVideo={updateVideo}
              removeVideo={removeVideo}
              onTimeUpdate={(t) => { editorCurrentTimeRef.current = t; }}
            />
          </section>
        </div>

        {/* Bottom preview */}
        <div className={styles.previewSection}>
          <PreviewPlayer videos={videos} />
        </div>
      </main>

      <Footer />

      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
    </div>
  );
}
