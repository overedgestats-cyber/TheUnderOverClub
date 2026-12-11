import { auth } from "@clerk/nextjs/server";
import { pageMetadata } from "@/lib/seo/metadata";
import Link from "next/link";

import { getConfiguredPlans } from "@/lib/stripe/plans";
import RetroHero from "@/components/retro/RetroHero";
import TrackedCheckoutForm from "@/components/analytics/TrackedCheckoutForm";

import styles from "./subscription.module.css";

export const metadata = pageMetadata(
  "Football Picks Membership | Daily, Weekly & Monthly Plans",
  "Access premium football analytics, historical comparisons, model performance reports and published predictions. Daily, Weekly, Monthly and Yearly plans.",
  "/subscription",
);

export const dynamic = "force-dynamic";

export default async function SubscriptionPage() {
  const { isAuthenticated } = await auth();

  let plans: Awaited<ReturnType<typeof getConfiguredPlans>> = [];
  let configError = false;

  try {
    plans = await getConfiguredPlans();
  } catch (error) {
    configError = true;

    console.error(
      "Subscription plan configuration error:",
      error instanceof Error ? error.message : error,
    );
  }

  return (
    <div className={styles.page}>
      <RetroHero
        eyebrow="MEMBERSHIP"
        title={
          <>
            UNLOCK <span className={styles.gold}>PREMIUM</span>
          </>
        }
        subtitle="EVERY PLAN UNLOCKS THE SAME PREMIUM ANALYTICS AND OFFICIAL PREMIUM PICKS."
        badge="SECURE CHECKOUT"
        variant="gold"
      />

      {configError ? (
        <div className={styles.notice}>
          SUBSCRIPTION PLANS ARE TEMPORARILY UNAVAILABLE. PLEASE TRY AGAIN
          SHORTLY.
        </div>
      ) : null}

      {!configError && plans.length === 0 ? (
        <div className={styles.notice}>
          ACCESS PLANS HAVE NOT BEEN CONFIGURED YET.
        </div>
      ) : null}

      {plans.length > 0 ? (
        <section className={styles.planGrid}>
          {plans.map((plan, index) => (
            <article
              className={`${styles.plan} ${styles[plan.key] ?? ""}`}
              key={plan.key}
            >
              {plan.badge ? (
                <div className={styles.badge}>{plan.badge}</div>
              ) : null}

              <span className={styles.planName}>{plan.name.toUpperCase()}</span>

              <h2>{plan.amount ?? "PRICE UNAVAILABLE"}</h2>

              <p>{plan.description}</p>

              <ul>
                <li>FULL PREMIUM PICKS ACCESS</li>
                <li>ALL THREE PREMIUM MARKETS</li>
                <li>OFFICIAL PUBLISHED PICKS ONLY</li>
                <li>ADVANCED MATCH FINDER</li><li>MULTI-SEASON ANALYTICS</li><li>MODEL PERFORMANCE EXPLORER</li><li>PERSONAL DASHBOARD &amp; CSV REPORTS</li>
              </ul>

              {isAuthenticated ? (
                <TrackedCheckoutForm
                  plan={plan.key}
                  label={
                    plan.key === "daily"
                      ? "GET DAY PASS"
                      : "CHOOSE PLAN"
                  }
                />
              ) : (
                <Link
                  className={styles.button}
                  href="/sign-in?redirect_url=/subscription"
                >
                  SIGN IN TO CONTINUE
                </Link>
              )}

              <small className={styles.slot}>PLAN SLOT {index + 1}</small>
            </article>
          ))}
        </section>
      ) : null}

      <section className={styles.lowerGrid}>
        <article className={styles.features}>
          <div className={styles.sectionTitle}>
            <span>★</span>
            <h2>PREMIUM MEMBER PERKS</h2>
          </div>

          <div className={styles.featureRows}>
            <div><strong>FEATURE</strong><span>FREE</span><b>PREMIUM</b></div>
            {[
              ["Basic team statistics","✓","✓"],["Current-season statistics","✓","✓"],["Historical multi-season comparisons","—","✓"],["Advanced statistical filters","—","✓"],["Detailed corners and cards analysis","Limited","✓"],["Dedicated xG / xGA analytics (where available)","—","✓"],["Advanced head-to-head analysis","Limited","✓"],["Custom match watchlist","—","✓"],["Personalised football dashboard","—","✓"],["Historical report export (CSV / Excel compatible)","—","✓"],["Advanced model performance breakdown","—","✓"],["Full daily prediction board","—","✓"],["Public historical ROI","✓","✓"],["Betslip calculator","✓","✓"],
            ].map(([label,free,paid])=><div key={label}><p>{label}</p><span>{free}</span><b>{paid}</b></div>)}
          </div>
          <p>Historical data and xG availability depend on provider coverage. Premium event reports use up to 60 completed matches per selection.</p>
          <Link className={styles.button} href="/premium">OPEN PREMIUM ANALYTICS</Link>
        </article>

        <article className={styles.checkoutPanel}>
          <div className={styles.trophy}>♛</div>

          <strong>
            SAME PREMIUM ACCESS.
            <br />
            CHOOSE YOUR ACCESS PERIOD.
          </strong>

          <p>
            Daily, Weekly, Monthly and Yearly plans unlock the same premium analytics tools and Premium Picks for their respective access periods.
          </p>

          <div className={styles.secure}>■ PAYMENTS PROCESSED BY STRIPE</div>
        </article>
      </section>
    </div>
  );
}
