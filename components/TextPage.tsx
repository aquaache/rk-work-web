import type { ReactNode } from "react";

export function TextPage({
  title,
  sections,
}: {
  title: string;
  sections: { heading: string; body: ReactNode }[];
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl">{title}</h1>
      <div className="mt-10 divide-y divide-line">
        {sections.map((section) => (
          <section key={section.heading} className="py-7">
            <h2 className="text-xl font-semibold">{section.heading}</h2>
            <div className="mt-3 space-y-2 text-base leading-relaxed text-body">{section.body}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
