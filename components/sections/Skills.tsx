/** Where each skill was used, only as far as the project pages say so. "designs" means designed for, not coded. */
const places = { fourpointo: "4pointO", checkinn: "CheckInn", crisis: "Global Crisis Signal Agent", designs: "My two system designs" };
type Place = keyof typeof places;
type Skill = [name: string, ...usedIn: Place[]];

const groups: [string, Skill[]][] = [
  ["Languages", [["TypeScript", "fourpointo", "checkinn"], ["JavaScript"], ["Python", "crisis", "designs"], ["Java"], ["SQL", "checkinn"], ["HTML and CSS", "fourpointo", "checkinn"]]],
  ["Frameworks and data", [["Next.js", "fourpointo", "checkinn"], ["React", "fourpointo", "checkinn", "designs"], ["FastAPI", "designs"], ["Flask", "crisis", "designs"], ["Supabase", "fourpointo", "checkinn"], ["PostgreSQL", "fourpointo", "checkinn"], ["Stripe", "checkinn"], ["Docker", "designs"]]],
  ["Tools", [["Git and GitHub", "fourpointo", "crisis", "designs"], ["Vercel", "fourpointo", "checkinn"], ["Linux"], ["Postman"], ["PlantUML"], ["Lucidchart"]]],
];

export function Skills() {
  return (
    <section id="skills" className="skill" aria-labelledby="skills-title">
      <div className="wrap skill-grid">
        <h2 id="skills-title">Skills and education</h2>
        <div className="skill-list">
          <fieldset>
            <legend>Show what I used in</legend>
            {(Object.keys(places) as Place[]).map((place) => (
              <label className="pick" key={place}><input type="radio" name="skill-place" value={place} defaultChecked={place === "fourpointo"} /><span>{places[place]}</span></label>
            ))}
          </fieldset>
          {groups.map(([group, skills]) => (
            <div className="skill-group" key={group}>
              <h3>{group}</h3>
              <ul>
                {skills.map(([name, ...usedIn]) => (
                  <li key={name} data-in={usedIn.join(" ")}>{name}{usedIn.length > 0 && <span className="sr"> (used in {usedIn.map((place) => places[place]).join(", ")})</span>}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="skill-study">
          <h3>Education</h3>
          <p className="big">B.S. in Software Engineering</p>
          <p>San José State University, expected May 2028</p>
          <h3>Certifications</h3>
          <p>IBM SkillsBuild</p>
          <ul>
            <li>Foundations for Understanding AI</li>
            <li>Getting Started with Artificial Intelligence</li>
            <li>Cloud Computing Fundamentals</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
