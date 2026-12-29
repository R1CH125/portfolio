/** The ThreadSafe login, redrawn from the original diagram. Wide screens get the drawing, phones and screen readers get the same steps as a list. */
const people = ["User", "Client app", "Auth service", "MFA service", "Session service"];
const lane = [58, 210, 350, 482, 622];

type Message = { from: number; to: number; text: string; reply?: boolean; mfa?: boolean };
const messages: Message[] = [
  { from: 0, to: 1, text: "Username, password" },
  { from: 1, to: 2, text: "Check credentials" },
  { from: 2, to: 1, text: "Credentials result", reply: true },
  { from: 1, to: 3, text: "Verify with MFA", mfa: true },
  { from: 3, to: 0, text: "Ask the user to verify", mfa: true },
  { from: 0, to: 3, text: "Verification", reply: true, mfa: true },
  { from: 3, to: 1, text: "User verified", reply: true, mfa: true },
  { from: 1, to: 4, text: "Start a session" },
  { from: 4, to: 1, text: "Session token", reply: true },
  { from: 1, to: 0, text: "Login succeeded", reply: true },
];
const rowY = (i: number) => 84 + i * 40;

export function LoginDiagram() {
  const mfa = messages.flatMap((m, i) => (m.mfa ? [i] : []));
  const top = rowY(mfa[0]) - 27, bottom = rowY(mfa[mfa.length - 1]) + 11;
  return (
    <>
      <svg className="early-login" viewBox="0 0 690 474" aria-hidden="true">
        {people.map((name, i) => (
          <g key={name}>
            <path d={`M${lane[i]} 38V470`} strokeDasharray="3 6" opacity=".6" />
            <rect x={lane[i] - 57} y="2" width="114" height="36" />
            <text x={lane[i]} y="25" textAnchor="middle" className="is-name">{name}</text>
          </g>
        ))}
        <rect x="14" y={top} width="532" height={bottom - top} />
        <text x="68" y={top + 20}>If MFA is on</text>
        {messages.map((m, i) => {
          const a = lane[m.from], b = lane[m.to], y = rowY(i), way = Math.sign(b - a);
          return (
            <g key={m.text} className="is-step" style={{ "--i": i } as React.CSSProperties}>
              <path d={`M${a} ${y}H${b}`} strokeDasharray={m.reply ? "8 5" : undefined} />
              <path d={`M${b} ${y}l${-9 * way} -5v10z`} className="is-tip" />
              <text x={Math.min(a, b) + 10} y={y - 7}>{m.text}</text>
            </g>
          );
        })}
      </svg>
      <ol className="early-steps">
        {messages.map((m) => <li key={m.text}><strong>{people[m.from]} to {people[m.to].toLowerCase().replace("mfa", "MFA")}</strong> {m.text}{m.mfa ? " (if MFA is on)" : ""}</li>)}
      </ol>
    </>
  );
}
