type Job = { name: string; role: string; dates: string; text: string; paint: "tomato" | "cobalt" | "marigold"; from: number; months: number; ongoing?: boolean };

const months = ["May", "June", "July", "August", "September", "October", "November", "December", "Now"];

/** `from` counts from May 2026, and `months` includes the first and last month. */
const jobs: Job[] = [
  { name: "4pointO", role: "Project manager and developer, Applied Software Engineering Club", dates: "August 2026 to now", paint: "tomato", from: 3, months: 6, ongoing: true,
    text: "I run weekly sprints for our team of 7 student developers, and wrote 76 of the 116 pull requests merged by the end of December 2026." },
  { name: "CheckInn", role: "Tech lead and full-stack developer", dates: "August to December 2026", paint: "cobalt", from: 3, months: 5,
    text: "I led a student team from the first idea to a live demo of hotel search and booking." },
  { name: "Handshake AI Fellowship", role: "AI fellow", dates: "May to August 2026", paint: "marigold", from: 0, months: 4,
    text: "I wrote adversarial prompts to expose weak reasoning and factual errors in AI models, and graded responses against structured criteria." },
];

export function Experience() {
  return (
    <section id="experience" className="exp" aria-labelledby="experience-title">
      <div className="wrap">
        <div className="exp-top">
          <h2 id="experience-title">Experience</h2>
          <p>Each crate is as long as the work lasted. 4pointO and CheckInn overlapped from August to December 2026.</p>
        </div>
        <ol className="exp-lanes">
          {jobs.map((job) => (
            <li key={job.name} style={{ "--from": job.from, "--months": job.months } as React.CSSProperties}>
              <div className={`exp-crate exp-${job.paint}${job.ongoing ? " exp-ongoing" : ""}`}>
                <div className="exp-name"><h3>{job.name}</h3><p>{job.dates}</p></div>
                <p className="exp-role">{job.role}</p>
                <p>{job.text}</p>
              </div>
              <div className="exp-belt" aria-hidden="true">
                {months.map((month, i) => <span key={month} className={i >= job.from && i < job.from + job.months ? "is-on" : undefined}>{month === "Now" ? month : month[0]}</span>)}
              </div>
            </li>
          ))}
        </ol>
        <div className="exp-months" aria-hidden="true">{months.map((month) => <span key={month}>{month}</span>)}</div>
      </div>
    </section>
  );
}
