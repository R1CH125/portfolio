/** Extra detail that is folded away on narrow screens and always shown on wide ones. See .more in base.css. */
export function More({ title, children }: { title: string; children: React.ReactNode }) {
  return <details className="more"><summary className="cap">{title}</summary>{children}</details>;
}
