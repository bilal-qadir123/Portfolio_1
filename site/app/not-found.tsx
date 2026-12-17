import Link from "next/link";
import "./story.css";

export default function NotFound() {
  return (
    <main className="nf">
      <div className="nf__card" aria-hidden="true" />
      <h1 className="display-l">Sorry, this page isn’t available.</h1>
      <p>The link may be broken, or the post may have been removed.</p>
      <Link className="pill" href="/">Back to the feed</Link>
    </main>
  );
}
