import { chapterById } from "@/content/chapters";
import type { ReactNode, Ref } from "react";

type Props = {
  id: string;
  className?: string;
  children: ReactNode;
  labelledBy?: string;
  ref?: Ref<HTMLElement>;
};

/** A story chapter. Its data attributes feed the light arc and the nav pill (lib/scroll.tsx). */
export function Chapter({ id, className, children, labelledBy, ref }: Props) {
  const c = chapterById(id)!;
  return (
    <section
      ref={ref}
      id={id}
      className={`chapter chapter--${id} ${className ?? ""}`}
      data-chapter={id}
      data-label={c.label}
      data-bg={c.bg}
      data-bg2={c.bg2}
      data-ink={c.ink}
      aria-labelledby={labelledBy}
      style={{ color: c.ink }}
    >
      {children}
    </section>
  );
}
