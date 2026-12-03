import { wrap } from "./ui";

export function SimplePage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={`${wrap} grid content-start gap-4 py-16`}>
      <h1 className="text-3xl font-bold text-ink">{title}</h1>
      {children}
    </div>
  );
}
