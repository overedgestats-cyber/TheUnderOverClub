import Image from "next/image";
import Link from "next/link";
import styles from "./RetroHero.module.css";

type Props = {
  eyebrow: string;
  title: React.ReactNode;
  subtitle: string;
  badge?: React.ReactNode;
  variant?: "green" | "gold" | "blue" | "purple";
  home?: boolean;
};
export default function RetroHero({eyebrow, title, subtitle, badge, home = false}: Props) {
  return (
    <section className={home ? styles.homeHero : styles.hero}>
      {home && <Image className={styles.heroImage} src="/brand/euro-arcade-bowl.jpg" alt="" width={1408} height={1024} priority sizes="(max-width: 760px) 100vw, 65vw" />}
      <div className={styles.seoCopy}>
        <span>{eyebrow}</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {badge ? <div className={styles.badge}>{badge}</div> : null}
        {home && <div className={styles.actions}><Link className={styles.primary} href="/today">Today&apos;s free picks →</Link><Link className={styles.secondary} href="/subscription">View subscription plans</Link></div>}
      </div>
    </section>
  );
}
