import styles from './Header.module.css';

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <span className={styles.logo}>CHEONAN</span>
        <span className={styles.subtitle}>Travel Video Manager</span>
      </div>
      <div className={styles.right}>
        <span className={styles.hint}>Press <kbd>F</kbd> to load videos</span>
      </div>
    </header>
  );
}
