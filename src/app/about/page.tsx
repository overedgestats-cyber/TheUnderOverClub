import Link from "next/link";

import RetroHero from "@/components/retro/RetroHero";
import { pageMetadata, SITE_URL } from "@/lib/seo/metadata";
import styles from "./page.module.css";

export const metadata = pageMetadata(
  "About Us | Our Football Prediction Method",
  "Meet The Under Over Club. Learn how our football prediction models evaluate odds, find value in O/U 2.5, BTTS, 1X2 and Double Chance, and track ROI transparently.",
  "/about",
);

const structuredData = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: "About The Under Over Club",
  url: `${SITE_URL}/about`,
  mainEntity: {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "The Under Over Club",
    url: SITE_URL,
    logo: `${SITE_URL}/brand/under-over-club-logo.png`,
    email: "theunderoverclub@gmail.com",
    slogan: "Stats. Goals. Profit. In that order.",
  },
};

const principles = [
  {
    icon: "▥",
    label: "THE MODEL",
    title: "We start with the numbers.",
    text: "We review recent performances, home-and-away trends, scoring and conceding patterns, and market-specific indicators. These inputs help form a probability estimate—not a certainty.",
    accent: "green",
    href: "/guides",
    link: "EXPLORE GUIDES",
  },
  {
    icon: "◆",
    label: "VALUE OVER VOLUME",
    title: "Not every match deserves a bet.",
    text: "We compare estimated probabilities against the implied probability in decimal odds. A match can be attractive to watch but still offer no qualifying value selection.",
    accent: "gold",
    href: "/today",
    link: "VIEW FREE PICKS",
  },
  {
    icon: "◎",
    label: "VERIFIABLE RESULTS",
    title: "Every result belongs in the record.",
    text: "Our published picks include winners and losers. Settlement updates the result, while publication-time picks and prices are preserved. We focus on ROI, profit in units, and sample size.",
    accent: "blue",
    href: "/statistics",
    link: "VIEW STATISTICS",
  },
  {
    icon: "◇",
    label: "RESPONSIBLE PLAY",
    title: "No guarantees. No shortcuts.",
    text: "Football is unpredictable and losing runs are possible. We provide statistical information, not financial guarantees. Only wager where lawful, and never risk money you cannot afford to lose.",
    accent: "purple",
    href: "/responsible-play",
    link: "PLAY RESPONSIBLY",
  },
] as const;

export default function AboutPage() {
  return (
    <main className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <RetroHero
        eyebrow="WELCOME TO THE CLUB"
        title={<>ABOUT THE UNDER OVER CLUB</>}
        subtitle="STATS. GOALS. PROFIT. IN THAT ORDER."
        badge="DATA BEFORE HYPE"
        variant="green"
      />

      <section className={styles.statusStrip} aria-label="Our values">
        <div><span className={styles.green}>▥</span><p><small>APPROACH</small><strong>STATISTICS</strong></p></div>
        <div><span className={styles.gold}>◆</span><p><small>SELECTION</small><strong>VALUE</strong></p></div>
        <div><span className={styles.blue}>◎</span><p><small>PERFORMANCE</small><strong>ROI</strong></p></div>
        <div><span className={styles.purple}>◇</span><p><small>PHILOSOPHY</small><strong>TRANSPARENCY</strong></p></div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelTitle}>
          <div><span>★</span><h2>OUR STORY</h2></div>
          <strong>FOOTBALL + DATA</strong>
        </div>
        <div className={styles.intro}>
          <div className={styles.introBadge}>TUOC</div>
          <div>
            <h1>BUILT FOR FANS WHO LOOK BEYOND THE SCORELINE.</h1>
            <p>
              The Under Over Club is a football analysis and prediction platform.
              We created it around a simple principle: opinions are easy,
              but a disciplined approach needs evidence, clear prices and
              a visible record of results.
            </p>
            <p>
              We analyse European domestic football and selected international
              competitions, looking for differences between our estimated
              outcome probabilities and the probabilities implied by bookmaker odds.
              We do not claim to know the future or to win every pick.
            </p>
            <p>
              The goal is to evaluate selections consistently, publish them
              clearly and measure performance over time instead of celebrating
              wins while ignoring losses.
            </p>
          </div>
        </div>
      </section>

      <figure style={{
        margin: 0,
        overflow: "hidden",
        border: "3px solid var(--retro-line)",
        background: "#05080b",
        boxShadow: "inset 0 0 0 2px #020304, 4px 4px 0 #000",
      }}>
        <img
          src="/brand/about-club-wales.jpg"
          alt="Wales football players celebrating with a banner reading Stats. Goals. Profit. In that Order."
          loading="lazy"
          decoding="async"
          style={{
            display: "block",
            width: "100%",
            height: "auto",
          }}
        />
        <figcaption style={{
          padding: "14px 18px",
          color: "var(--retro-cream)",
          fontSize: "12px",
          letterSpacing: "0.05em",
          textAlign: "center",
        }}>
          STATS. GOALS. PROFIT. IN THAT ORDER.
        </figcaption>
      </figure>

      <section className={styles.panel}>
        <div className={styles.panelTitle}>
          <div><span>◆</span><h2>HOW WE WORK</h2></div>
          <strong>4 CORE PRINCIPLES</strong>
        </div>
        <div className={styles.grid}>
          {principles.map((item) => (
            <article key={item.label} className={`${styles.card} ${styles[item.accent]}`}>
              <div className={styles.cardHeader}>
                <span aria-hidden="true">{item.icon}</span>
                <small>{item.label}</small>
              </div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <Link href={item.href}>{item.link} ▶</Link>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelTitle}>
          <div><span>●</span><h2>WHAT YOU GET</h2></div>
          <strong>FREE + PREMIUM</strong>
        </div>
        <div className={styles.grid}>
          <article className={`${styles.card} ${styles.green}`}>
            <div className={styles.cardHeader}><span>●</span><small>FREE ACCESS</small></div>
            <h3>Daily free football picks</h3>
            <p>
              Our public selection process focuses on Over/Under 2.5 goals.
              Picks are published when fixtures meet our qualifying rules.
              You can review the selections without a subscription and check
              their historical performance.
            </p>
            <Link href="/today">TODAY&apos;S FREE PICKS ▶</Link>
          </article>
          <article className={`${styles.card} ${styles.gold}`}>
            <div className={styles.cardHeader}><span>◆</span><small>MEMBERSHIP</small></div>
            <h3>More markets. A wider match board.</h3>
            <p>
              Paid Picks cover Over/Under 2.5, Both Teams to Score (BTTS),
              1X2 and Double Chance. Qualified selections show their supporting
              odds and model estimates. A listed fixture does not automatically
              mean there is a recommended bet.
            </p>
            <Link href="/subscription">EXPLORE MEMBERSHIP ▶</Link>
          </article>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelTitle}>
          <div><span>◎</span><h2>WHY ROI MATTERS</h2></div>
          <strong>TRACK THE FULL RECORD</strong>
        </div>
        <div className={styles.intro}>
          <div className={styles.introBadge}>ROI</div>
          <div>
            <h1>THE SCOREBOARD IS MORE THAN WINS.</h1>
            <p>
              Winning a high percentage of predictions does not automatically
              mean they are profitable at the odds available. Return on
              investment (ROI) measures net units won or lost relative to
              the units staked on priced, settled selections.
            </p>
            <p>
              Our Statistics page reports Free Picks and Paid Picks separately.
              Pending picks do not count toward ROI. We display wins and
              losses alike, so visitors can assess the track record rather
              than relying on a highlight reel.
            </p>
            <p>
              The site-wide header displays an equal-weighted average of
              Free Picks ROI and Paid Picks ROI. This is different from
              the pooled ROI across all picks.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.contactPanel}>
        <div>
          <span>CONTACT THE CLUB</span>
          <h2>QUESTIONS, FEEDBACK OR PARTNERSHIPS?</h2>
          <p>We welcome questions about our methodology, published results and membership.</p>
          <a href="mailto:theunderoverclub@gmail.com">theunderoverclub@gmail.com</a>
        </div>
        <div className={styles.actions}>
          <Link href="/today">FREE PICKS</Link>
          <Link href="/statistics">STATISTICS</Link>
          <Link href="/guides">GUIDES</Link>
          <Link href="/subscription">MEMBERSHIP</Link>
        </div>
      </section>
    </main>
  );
}
