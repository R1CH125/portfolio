/** A name whose letters spring up like toy blocks under the pointer. Give the heading around it the name as its aria-label. */
export function Letters({ text }: { text: string }) {
  let count = 0;
  return (
    <span className="letters" aria-hidden="true">
      {text.split(" ").map((word, w) => (
        <span className="letters-word" key={w}>
          {w > 0 && " "}
          {[...word].map((letter, i) => <span key={i} data-paint={count++ % 5}><b>{letter}</b></span>)}
        </span>
      ))}
    </span>
  );
}
