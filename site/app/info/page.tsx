import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";
import { projects } from "@/content/projects";
import "./info.css";

export const metadata: Metadata = {
  title: "The short version",
  description: `${site.name} — bio, experience, skills, tools, work and contact on one page.`,
};

/** Plain, fast, fully accessible one-page version for recruiters (§8). */
export default function Info() {
  const c = site.contact;
  return (
    <main className="info">
      <header className="info__head">
        <p className="info__pill pill">{site.sticker}</p>
        <h1 className="display">{site.name}</h1>
        <p className="info__roles">{site.roles.join(" · ")}</p>
        <p>
          <Link className="link" href="/">← The full story</Link>
        </p>
      </header>

      <section aria-labelledby="i-about">
        <h2 id="i-about">About</h2>
        {site.hello.bio.map((p) => <p key={p}>{p}</p>)}
        <ul className="info__stats">
          {site.hello.stats.map((s) => (
            <li key={s.label}><strong>{s.value}{s.suffix}</strong> {s.label}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="i-exp">
        <h2 id="i-exp">Experience</h2>
        <ol className="info__list">
          {[...site.experience].reverse().map((x) => (
            <li key={x.company}>
              <h3>{x.role} · {x.company}</h3>
              <p className="info__muted">{x.dates}</p>
              <p>{x.summary}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="i-skills" className="info__cols">
        <div>
          <h2 id="i-skills">Hard skills</h2>
          <ul>{site.hardSkills.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div>
          <h2>Soft skills</h2>
          <ul>{site.softSkills.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div>
          <h2>Tools</h2>
          <ul>{site.tools.map((t) => <li key={t.name}>{t.name}{t.note ? ` (${t.note})` : ""}</li>)}</ul>
        </div>
      </section>

      <section aria-labelledby="i-work">
        <h2 id="i-work">Work</h2>
        <ul className="info__list">
          {projects.map((p) => (
            <li key={p.slug}>
              <h3><Link className="link" href={`/work/${p.slug}/`}>{p.title}</Link></h3>
              <p>{p.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="i-contact">
        <h2 id="i-contact">{c.headline}</h2>
        <ul className="info__list">
          <li><a className="link" href={`mailto:${c.email}`}>{c.email}</a></li>
          <li><a className="link" href={c.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          <li>{c.location}</li>
        </ul>
      </section>
    </main>
  );
}
