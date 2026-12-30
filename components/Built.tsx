/** What I made in a project, as short labels a reader can take in at a glance. */
export function Built({ items }: { items: string[] }) {
  return (
    <div className="built">
      <h3>What I built</h3>
      <ul className="chips">{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}
