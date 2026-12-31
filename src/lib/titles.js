// Reads what a person typed and says how well a job title or a company name fits it.
// Different spellings of the same job. A title with one of them is found by all of them.
const SAME = [
  ['frontend', 'front end'], ['backend', 'back end'], ['fullstack', 'full stack'], ['developer', 'engineer'],
  ['sde', 'swe', 'software engineer', 'software developer', 'software development engineer'],
  ['ml', 'machine learning'], ['genai', 'gen ai', 'generative ai'], ['qa', 'quality assurance'], ['pm', 'product manager'],
  ['hr', 'human resource', 'human resources'], ['recruiter', 'recruitment', 'talent acquisition'],
  ['bde', 'business development executive'], ['bdm', 'business development manager'],
];
// "Node.js", "NodeJS" and "Node JS" all become "node". Symbols go, except in names like C++ and C#.
const plain = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/\.net\b/g, ' dotnet').replace(/(?<=\w)[. ]?js\b/g, '').replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();

// Gives nothing back when no words were typed. Otherwise 2 is the exact words, 1 is every word in some form, 0 is no match.
export function titleFit(typed = '') {
  const words = plain(typed).split(' ').filter((w) => w && !/^(jobs?|roles?)$/.test(w));
  if (!words.length) return undefined;
  const exact = ` ${words.join(' ')} `;
  // "designers" also finds "designer".
  const starts = words.map((w) => ` ${w.length > 3 ? w.replace(/s$/, '') : w}`);
  return (title) => {
    const text = ` ${plain(title)} `;
    if (text.includes(exact)) return 2;
    const all = text + SAME.filter((g) => g.some((p) => text.includes(` ${p} `))).flat().join(' ');
    return starts.every((w) => all.includes(w)) ? 1 : 0;
  };
}

const tight = (s) => s.replace(/ /g, '');
// Small words go, unless that leaves nothing to search for, as in AT&T.
const wordsOf = (typed) => {
  const all = plain(typed).split(' ').filter(Boolean); const kept = all.filter((w) => !/^(the|jobs?|roles?|careers?|hiring|at|in)$/.test(w));
  return kept.join('').length < 2 ? all : kept;
};
// The same for company names, so "supply6", "Supply 6" and "supply6 jobs" find Supply6. 3 is the whole name, 2 its first words,
// 1 a looser match that is only worth showing when nothing else was found. "sales" is only a loose match for Salesforce.
// "supply6 intern" also works: words that are not in the name must be in the job title.
export function companyFit(typed = '') {
  const words = wordsOf(typed); const joined = tight(words.join(' '));
  const splits = words.slice(1).flatMap((_, i) => [[words.slice(0, i + 1), words.slice(i + 1)], [words.slice(i + 1), words.slice(0, i + 1)]])
    .map(([name, rest]) => [` ${name.join(' ')} `, titleFit(rest.join(' '))]).filter(([, fits]) => fits);
  return (company = '', title = '') => {
    const name = ` ${wordsOf(company).join(' ')} `;
    if (joined.length < 2 || !name.trim()) return 0;
    if (tight(name) === joined) return 3;
    if (name.startsWith(` ${words.join(' ')} `)) return 2;
    if (splits.some(([part, fits]) => name.startsWith(part) && fits(title))) return 1;
    return name.includes(` ${words.join(' ')} `) || (joined.length > 2 && tight(name).startsWith(joined)) ? 1 : 0;
  };
}
