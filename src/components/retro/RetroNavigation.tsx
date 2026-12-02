"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import styles from "./RetroShell.module.css";

const items = [
  { href: "/", label: "Home" },
  { href: "/today", label: "Free Picks" },
  { href: "/paid-picks", label: "Paid Picks" },
  { href: "/statistics", label: "Statistics" },
  { href: "/stats/over-2-5-leagues", label: "League Stats" },
  { href: "/guides", label: "Guides" },
  { href: "/game", label: "Game" },
  { href: "/subscription", label: "Subscription" },
  { href: "/about", label: "About" },
];
export default function RetroNavigation({signedIn, mobile = false}: {signedIn: boolean; mobile?: boolean}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = [...items, {href: signedIn ? "/account" : "/sign-in", label: signedIn ? "Account" : "Sign in"}];
  const navigation = links.map(item => {
    const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
    return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={active ? styles.navItemActive : styles.navItem}>{item.label}</Link>;
  });
  if (mobile) return <div className={styles.mobileNav}>
    <button className={styles.menuButton} type="button" aria-expanded={open} aria-controls="mobile-primary-navigation" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"} <span aria-hidden="true">{open ? "×" : "☰"}</span></button>
    <nav id="mobile-primary-navigation" className={styles.mobileLinks} aria-label="Mobile navigation" hidden={!open}>{navigation}</nav>
  </div>;
  return <nav className={styles.sideNav} aria-label="Primary navigation">{navigation}</nav>;
}
