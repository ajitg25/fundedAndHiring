// Reads what a person typed and says how well a job title fits it.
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
