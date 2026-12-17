import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projects, getProject } from "@/content/projects";
import { OpenPost } from "@/components/viewer/OpenPost";
import { chapters } from "@/content/chapters";
import "../../viewer.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  return p ? { title: p.title, description: p.description } : {};
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  const chapter = chapters.find((c) => c.project === p.slug);
  return (
    <main className="viewer viewer--page" style={{ background: p.palette.bg }}>
      {/* the light arc doesn't run here: the site header takes the project's ink, so it reads on dark pages */}
      <style>{`html .chrome{color:${p.palette.ink}}`}</style>
      <Link className="pill viewer__close" href={chapter ? `/#${chapter.id}` : "/"}>
        Enter the story
      </Link>
      <OpenPost project={p} />
    </main>
  );
}
