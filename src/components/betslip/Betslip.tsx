"use client";
import { ClubBadge, CompetitionBadges } from "@/components/football/FootballBadges";

import { useAuth } from "@clerk/nextjs";
import LiveMatchScore from "@/components/live-scores/LiveMatchScore";

import { createContext, useContext, useState, type ReactNode } from "react";
import styles from "./Betslip.module.css";

type SlipPick = {
  id: string;
  fixtureId: number | null;
  kickoffAt?: string | null;
  home: string;
  away: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  leagueId?: number | null;
  country?: string | null;
  selection: string;
  odds: number | null;
  resultStatus: string;
};

type Leg = {
  key: string;
  fixtureId: number | null;
  kickoffAt?: string | null;
  match: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  leagueId?: number | null;
  country?: string | null;
  selection: string;
  odds: string;
};

const SlipContext = createContext<{
  added: string[];
  add: (pick: SlipPick, paid: boolean) => void;
} | null>(null);

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

function readDecimal(value: string) {
  const clean = value.trim().replace(",", ".");
  return /^\d+(?:\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

export function BetslipProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  return <SessionBetslip key={userId ?? "guest"}>{children}</SessionBetslip>;
}

function SessionBetslip({ children }: { children: ReactNode }) {
  const [legs, setLegs] = useState<Leg[]>([]);
  const [stake, setStake] = useState("10");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  function add(pick: SlipPick, paid: boolean) {
    const key = `${paid ? "paid" : "free"}-${pick.id}`;
    const match = `${pick.home} vs ${pick.away}`;
    setOpen(true);

    if (legs.some((leg) => leg.key === key)) return;
    if (legs.some((leg) => pick.fixtureId !== null && leg.fixtureId !== null
      ? leg.fixtureId === pick.fixtureId
      : leg.match.toLowerCase() === match.toLowerCase())) {
      setMessage("This match is already on the slip. Use one selection per match.");
      return;
    }
    setMessage("");
    setLegs([...legs, {
      key,
      fixtureId: pick.fixtureId,
      kickoffAt: pick.kickoffAt,
      match,
      homeLogo:pick.homeLogo,awayLogo:pick.awayLogo,leagueId:pick.leagueId,country:pick.country,
      selection: pick.selection,
      odds: pick.odds?.toFixed(2) ?? "",
    }]);
  }

  const stakeValue = readDecimal(stake);
  const odds = legs.map((leg) => readDecimal(leg.odds));
  const price = odds.reduce((combined, value) => combined * value, 1);
  const total = price * stakeValue;
  const valid = legs.length > 0 && stakeValue > 0 && odds.every((value) => value > 1) && Number.isFinite(total);

  return (
    <SlipContext.Provider value={{ added: legs.map((leg) => leg.key), add }}>
      {children}
      <div className={styles.dock}>
        {open && (
          <section className={styles.panel} id="betslip-calculator" aria-label="Betslip calculator">
            <header><h2>Betslip calculator</h2><button type="button" onClick={() => setOpen(false)}>Close</button></header>
            {message && <p role="status">{message}</p>}
            {legs.length === 0 ? <p>Add a selection from Free Picks or Premium Picks.</p> : (
              <>
                <ul className={styles.legs}>
                  {legs.map((leg) => (
                    <li key={leg.key}>
                      <div><strong><ClubBadge logo={leg.homeLogo}/><ClubBadge logo={leg.awayLogo}/>{leg.match}</strong><CompetitionBadges id={leg.leagueId} country={leg.country} size={20}/><br />{leg.selection}<LiveMatchScore fixtureId={leg.fixtureId} kickoffAt={leg.kickoffAt} /></div>
                      <label>Odds<input inputMode="decimal" value={leg.odds} onChange={(event) => {
                        const value = event.target.value;
                        setLegs((current) => current.map((item) => item.key === leg.key ? { ...item, odds: value } : item));
                      }} /></label>
                      <button type="button" aria-label={`Remove ${leg.match}`} onClick={() => {
                        setLegs((current) => current.filter((item) => item.key !== leg.key));
                        setMessage("");
                      }}>Remove</button>
                    </li>
                  ))}
                </ul>
                <label className={styles.stake}>Stake (€)<input inputMode="decimal" value={stake} onChange={(event) => setStake(event.target.value)} /></label>
                {valid ? (
                  <dl className={styles.totals} aria-live="polite">
                    <div><dt>{legs.length === 1 ? "Single odds" : "Combined odds"}</dt><dd>{price.toFixed(2)}</dd></div>
                    <div><dt>Potential return</dt><dd>{euros.format(total)}</dd></div>
                    <div><dt>Potential profit</dt><dd>{euros.format(total - stakeValue)}</dd></div>
                  </dl>
                ) : <p>Enter a stake above €0 and decimal odds above 1.00 for each selection.</p>}
                <p>Potential return includes your stake and assumes every selection wins.</p>
              </>
            )}
          </section>
        )}
        <button type="button" className={styles.trigger} aria-expanded={open} aria-controls={open ? "betslip-calculator" : undefined} onClick={() => setOpen(!open)}>
          Betslip{legs.length > 0 ? ` (${legs.length})` : ""}
        </button>
      </div>
    </SlipContext.Provider>
  );
}

export function AddToBetslip({ pick, paid = false }: { pick: SlipPick; paid?: boolean }) {
  const slip = useContext(SlipContext);
  if (!slip || pick.resultStatus !== "pending") return null;
  const added = slip.added.includes(`${paid ? "paid" : "free"}-${pick.id}`);
  return (
    <button className={styles.add} type="button" onClick={() => slip.add(pick, paid)}
      aria-label={`${added ? "View betslip for" : "Add to betslip"} ${pick.home} vs ${pick.away} · ${pick.selection}`}>
      {added ? "Added · View betslip" : "Add to betslip"}
    </button>
  );
}
