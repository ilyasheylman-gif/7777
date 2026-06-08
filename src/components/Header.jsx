import styles from './Header.module.css';

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <div className={styles.dot} />
        <span className={styles.logo}>Cheonan Travel</span>
        <span className={styles.subtitle}>Video Manager</span>
      </div>
      <span className={styles.hint}>Press <kbd>F</kbd> to load videos</span>
    </header>
  );
}
