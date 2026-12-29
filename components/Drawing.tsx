/** Puts one of our own SVG strings (lib/scene.ts) on the page. Always decoration, so it is hidden from screen readers. */
export function Drawing({ view, art, className }: { view: string; art: string; className?: string }) {
  return <svg className={className} viewBox={view} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />;
}
