"use client";

import { Fragment, useRef, useState } from "react";
import { site } from "@/content/site";
import { Chapter } from "../Chapter";
import { gsap, useGSAP, isCalm } from "@/lib/motion";
import { scrollToY, getLenis } from "@/lib/scroll";
import { feed } from "@/lib/feed";

/** 14 · All caught up — screens switch off, the moon becomes the email pill (§3.2). */
export function CaughtUp() {
  const root = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const c = site.contact;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(c.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      // the pill squishes as it swaps to "Copied ✓"
      const btn = root.current?.querySelector(".cu__email");
      if (btn && !isCalm()) gsap.fromTo(btn, { scaleX: 1.08, scaleY: 0.88 }, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "back.out(3)" });
    } catch {
      location.href = `mailto:${c.email}`;
    }
  };

  const rewind = () => {
    // the whole story rewinds in a 1.6s feed rush: the skeletons accelerate, then brake at the top
    if (!isCalm())
      gsap.timeline()
        .to(feed, { rush: 1, duration: 0.6, ease: "power3.in" })
        .to(feed, { rush: 0, duration: 0.6, ease: "brake" }, 1.0);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else scrollToY(0);
  };

  useGSAP(
    () => {
      const el = root.current!;
      const screens = el.querySelectorAll<HTMLElement>(".cu__screen");
      const chars = el.querySelectorAll<HTMLElement>(".cu__char");
      const moon = el.querySelector<HTMLElement>(".cu__moon")!;
      const email = el.querySelector<HTMLElement>(".cu__email")!;
      if (isCalm()) {
        gsap.set(screens, { opacity: 0 });
        return;
      }
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top 80%", end: "top top", scrub: 0.6 },
        defaults: { ease: "none" },
      });
      // screens switch off, one by one
      tl.to(screens, { scaleY: 0.02, duration: 0.15, stagger: { each: 0.012, from: "random" } }, 0)
        .to(screens, { scaleX: 0, opacity: 0, duration: 0.1, stagger: { each: 0.012, from: "random" } }, 0.12)
        .fromTo(el.querySelector(".cu__check path"), { strokeDashoffset: 40 }, { strokeDashoffset: 0, duration: 0.2 }, 0.25)
        .fromTo(el.querySelector(".cu__caught"), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.25)
        // the headline inflates — bookending "Hello"
        .fromTo(chars, { fontWeight: 200, opacity: 0, yPercent: 40 }, { fontWeight: 800, opacity: 1, yPercent: 0, duration: 0.3, stagger: 0.012 }, 0.4)
        // moon descends and stretches into the email pill
        .fromTo(moon, { y: "-55vh", width: "26vh", height: "26vh" }, { y: 0, width: () => email.offsetWidth, height: () => email.offsetHeight, duration: 0.35, ease: "power2.inOut" }, 0.45)
        .to(moon, { opacity: 0, duration: 0.05 }, 0.8)
        .fromTo(email, { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.78);
    },
    { scope: root },
  );

  return (
    <Chapter id="contact" ref={root} labelledBy="contact-title" className="cu">
      <div className="cu__screens" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} className="cu__screen" />
        ))}
      </div>
      <p className="cu__caught">
        <svg className="cu__check" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="40" strokeLinecap="round" />
        </svg>
        {c.caughtUp}
      </p>
      <h2 id="contact-title" className="cu__title shout" aria-label={c.headline}>
        {c.headline.split(" ").map((word, w) => (
          // the space sits between the word boxes, so the headline can wrap there
          <Fragment key={w}>
            {w > 0 ? " " : null}
            <span className="cu__word" aria-hidden="true">
              {word.split("").map((ch, i) => (
                <span key={i} className="cu__char">
                  {ch}
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </h2>
      <div className="cu__cta">
        <span className="cu__moon" aria-hidden="true" />
        <button className="pill cu__email" onClick={copy}>
          <span aria-live="polite">{copied ? "Copied ✓" : c.email}</span>
        </button>
        <a className="cu__mailto link" href={`mailto:${c.email}`}>
          Write an email
        </a>
      </div>
      <ul className="cu__links">
        <li><a className="link" href={c.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
        <li>{c.location}</li>
        {c.phone ? <li><a className="link" href={`tel:${c.phone}`}>{c.phone}</a></li> : null}
      </ul>
      <footer className="cu__foot">
        <button className="link" onClick={rewind}>Scroll again</button>
        <a className="link" href="/info/">The short version</a>
        <span>© 2026 {site.name}</span>
      </footer>
    </Chapter>
  );
}
