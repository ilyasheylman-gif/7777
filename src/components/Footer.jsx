import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.keys}>
        <span><kbd>F</kbd> Load</span>
        <span><kbd>I</kbd> In Point</span>
        <span><kbd>O</kbd> Out Point</span>
        <span><kbd>R</kbd> Reset</span>
        <span><kbd>D</kbd> Delete</span>
      </div>
      <div className={styles.copy}>
        Cheonan Travel Video Manager © 2024
      </div>
    </footer>
  );
}
