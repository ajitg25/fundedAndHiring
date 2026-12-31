// Every role on the site, and the rules that read a role from a job title. First match wins.
export const GROUPS = [
  { name: 'AI and data', roles: ['ML and AI engineer', 'GenAI, LLM and agents', 'Data scientist', 'Data and analytics', 'AI product, consulting and sales',
    'AI architect', 'MLOps and AI platform', 'Computer vision', 'Research and applied scientist', 'AI training and annotation'] },
  { name: 'Tech and product', roles: ['Product management', 'Software engineer', 'Frontend and full stack', 'Mobile', 'DevOps and cloud', 'QA and testing', 'Security', 'Design', 'Hardware and manufacturing'] },
  { name: 'Business', roles: ['Sales and business development', 'Marketing and growth', 'Customer success', 'Operations', 'HR and recruiting', 'Finance and legal', 'Other'] },
];
const GROUP = new Map(GROUPS.flatMap((g) => g.roles.map((r) => [r, g.name])));
export const groupOf = (role) => GROUP.get(role);

const ML = 'ML and AI engineer';
const AI = /\b(AI|A\.I\.|ML|MLOps|LLM|GenAI|NLP|machine learning|artificial intelligence|deep learning|data scien\w*|computer vision)\b/i;
export const isAI = (title) => AI.test(title);
const PRODUCT = /\bproduct (manager|management|owner|lead|leader|head|director)\b|\b(head|director|vp|vice president|chief)( of|,| -| –)? product\b(?! (marketing|design|engineering|sales|security|support|operations|development))|\bapm\b|^product intern/i;
export const isProduct = (title) => PRODUCT.test(title);

const first = (rules, title) => rules.find(([re]) => re.test(title))?.[1];
const AI_RULES = [[/computer vision/i, 'Computer vision'], [/mlops|ml ops|ai platform/i, 'MLOps and AI platform'], [/architect/i, 'AI architect'],
  [/research|applied scientist/i, 'Research and applied scientist'], [/data scien/i, 'Data scientist'], [/annotat|trainer|rater|tutor/i, 'AI training and annotation'],
  [/llm|genai|gen ai|generative|agent/i, 'GenAI, LLM and agents'], [/analyst|analytics|data engineer/i, 'Data and analytics']];
const AI_BUSINESS = /consult|product|sales|solutions/i;
export const aiRole = (title) => realRole(title, first(AI_RULES, title) ?? (AI_BUSINESS.test(title) ? 'AI product, consulting and sales' : ML));

// Titles about selling, marketing or hiring stay business jobs, even when they mention cloud or software.
const NOT_TECH = /\bsales\b|marketing|business develop|recruit|talent|cloud kitchen/i;
const HARDWARE = [[/mechanical|electrical|electronics|embedded|firmware|hardware|\bcivil\b|avionics|aerospace|mechatronic|robotics|\bpcb\b|\bvlsi\b|structural|propulsion|battery|thermal|\bcnc\b|instrumentation|(design|process|production|quality|site|service|test bench) engineer|manufactur|fabrication|casting|machinist|\bfitter\b|technician|sheet metal|\bnvh\b|\begse\b|\baxle\b|\brf\b|optical|cryogenic|satellite|astrodynamics|vehicle|powertrain|\bcfd\b|\bbrake|dynamics|\buav\b|chemical|\bmaterials\b|space systems|spacecraft|\bfpga\b|\basic\b|\brtl\b|sensor|radar|\bcad\b|solidworks|(signal|power) integrity|physical design|\banalog\b|\bsilicon\b/i, 'Hardware and manufacturing']];
const TECH = [
  [/\bandroid\b|\bios\b|flutter|react native|\bmobile (app|dev|engineer|application)/i, 'Mobile'],
  [/front[- ]?end|full[- ]?stack|\breact\b|angular|\bvue\b|\bui (developer|engineer)|web developer|\bmern\b|next\.?js|javascript/i, 'Frontend and full stack'],
  [/cyber|infosec|information security|security (engineer|analyst|architect|researcher|consultant|specialist)|appsec|devsecops|penetration|\bsoc (analyst|engineer|l\d)|vulnerab/i, 'Security'],
  [/devops|\bsre\b|site reliability|\bcloud\b|kubernetes|(platform|infrastructure|network) engineer|(system|network|database)s? admin|\bdba\b|\baws\b|\bazure\b|linux/i, 'DevOps and cloud'],
  [/\bqa\b|\bsdet\b|quality (assurance|analyst)|\btest(er|ing)\b|test (engineer|automation)|automation engineer/i, 'QA and testing'],
  [/\b(ui|ux)\b|designer|user (experience|research)|(product|graphic|visual|motion|packaging) design|design (lead|head|manager|director|intern)|head of design|illustrat|animat|\bvfx\b|art director|draftsperson/i, 'Design'],
];
const DATA = [[/data (engineer|analyst|analytics)|(business|product) analyst|business intelligence|\bbi (developer|analyst|engineer)|\banalytics\b/i, 'Data and analytics']];
const CODE = [[/software|back[- ]?end|\bsde\b|\bswe\b|programmer|developer|founding engineer|\brails\b|service ?now|\bsap\b|\berp\b|workday|solutions? architect|member of technical staff|information technology|\bit (intern|specialist|support|manager|executive|infrastructure)/i, 'Software engineer']];
const BUSINESS = [
  [/\bhr\b|\bhrbp\b|human resource|recruit|talent|people (ops|operations|partner|manager|success|team)|head of people|people (&|and) culture|learning (&|and) development|training manager/i, 'HR and recruiting'],
  [/(?<!key )\baccounts\b|accountant|accounting|financ|\btax\b|\baudit|treasury|payroll|legal|counsel|lawyer|compliance|company secretary|\brisk\b|controller|equity|derivatives|credit|underwrit|investment|\bfund\b|fp&a|secretarial|riskops|patent|investor relations|collections/i, 'Finance and legal'],
  [/customer (success|support|service|care|experience|onboarding|delight)|client (success|servicing|support|service)|support (engineer|specialist|executive|associate)|implementation|onboarding|help ?desk|client (engagement|partner)|engagement manager|\bguest\b|care associate|customer relations|\bcx\b/i, 'Customer success'],
  [/\bsales\b|business develop|\bbd[aemr]?\b|\bsdr\b|account (executive|manager|director)|key account|\bkam\b|pre-?sales|(client|customer) acquisition|lead (qualification|generation)|(city|zonal|regional) (head|manager|sales)|partnership|partner engagement|relationship (manager|executive|officer)|tele ?call|territory|area manager|\bgtm\b|revenue|go-to-market|alliances/i, 'Sales and business development'],
  [/marketing|growth|\bbrand|content|\bseo\b|social media|community|copywrit|communications|public relations|communication|influencer|\bvideo\b|youtube|search engine|paid media|retention|loyalty|activation|consumer insights|creative|campaign/i, 'Marketing and growth'],
  [/operation|\bops\b|supply chain|logistics|warehouse|procurement|purchase|inventory|fleet|(category|program|project|store|office|production|plant) manager|project coordinator|\badmin|executive assistant|founder.s office|vendor|coordinator|fulfil|(project|program|supply|facility|facilities) manage|sourcing|merchandis|marketplace|\bcategory\b|planning|quality control|(cluster|center|centre|branch|restaurant) manager|e-?commerce|quick commerce|catalog|\bstores\b/i, 'Operations'],
];
const LAST = [[/engineer|\bcto\b/i, 'Software engineer']];

// "AI" in a title is not enough to make it an AI engineering job: many are for video editors, designers and marketers.
// These are not engineers, unless the title plainly says so, as in "ML Engineer, Digital Marketing".
const CRAFT = [
  [/designer|graphics? artist|motion graphics|\bvfx artist|animator|(ai|ads?|animation|visual) artist|art director|visuali[sz]er/i, 'Design'],
  [/video (and |& )?(content )?(edit|creat|produc|mak|generator|special|lead|artist)|film ?mak|cinematograph|content (creat|writ|produc|market|mak)|copywrit|(?<!technical )\bwriter\b|\bai creators?\b|\bseo\b|social media|marketer|(digital|performance|brand|growth|product) marketing|marketing (manager|lead|specialist|associate|executive|intern|communication)/i, 'Marketing and growth'],
  [/recruiter|talent acquisition/i, 'HR and recruiting'],
];
const PLAINLY = /\b(AI|ML|machine learning|artificial intelligence|data|applied|software) (engineer|scientist|developer)\b/i;
const BUILDS = /engineer|developer|programmer|scientist|\bsde\b|\barchitect/i;
// Engineers of another kind, who work near AI.
const NEARBY = [
  [/(security|infosec|appsec) (engineer|software)|security (&|and) governance engineer|penetration|vulnerability/i, 'Security'],
  [/\bqa\b|\bsdet\b|engineer in test|quality engineer|test(ing)? (automation )?engineer|test automation/i, 'QA and testing'],
  [/devops|\bsre\b|site reliability/i, 'DevOps and cloud'],
  [/support engineer/i, 'Customer success'],
  [/(?<!(data|text) )\bmining|\bconstruction engineer|metocean|manufactur|firmware|\brtl\b|\bfpga\b|(?<!(speech|voice|audio|text) )\bsynthesis|physical design|analog|(verification|emulation) engineer|semiconductor|(signal|power) integrity|hardware engineer/i, 'Hardware and manufacturing'],
];
const TEACHES = [[/faculty|teacher|professor|lecturer|instructor|trainer|tutor|mentor|curriculum|annotat|data (collection|associate)|transcript|language specialist|benchmarking|for ai (data )?training/i, 'AI training and annotation']];
const ML_WORK = /machine learning|deep learning|reinforcement learning|\bML\b|member (of )?technical staff|\b(tech|technical) lead\b|full[- ]?stack|python|(\bAI|artificial intelligence)( \(AI\))? intern/i;
/** The role a title really belongs to, given the role it was filed under. */
export function realRole(title, role) {
  if (groupOf(role) !== 'AI and data' || role === 'AI training and annotation') return role;
  const craft = PLAINLY.test(title) ? undefined : first(CRAFT, title);
  if (craft) return craft;
  if (role !== ML) return role;
  if (BUILDS.test(title)) return first(NEARBY, title) ?? ML;
  return first([...TEACHES, ...TECH.filter(([, r]) => ['Security', 'QA and testing', 'Design'].includes(r))], title)
    ?? (ML_WORK.test(title) ? ML : first(BUSINESS, title) ?? 'AI product, consulting and sales');
}
export function roleOf(title) {
  if (isProduct(title)) return 'Product management';
  if (isAI(title)) return realRole(title, first(AI_RULES, title) ?? ML);
  const tech = NOT_TECH.test(title) ? undefined : first([...HARDWARE, ...TECH, ...DATA, ...CODE], title);
  return tech ?? first([...BUSINESS, ...LAST], title) ?? 'Other';
}
// For companies we know nothing else about: only clear software, product and design jobs.
// Building sites use "QA/QC" for checking construction work.
const ELSEWHERE = /\bqc\b|faculty|teacher|teaching|trainer|instructor|interior|fashion|jewel|garment|textile|apparel|furniture|\bcad\b|autocad/i;
export function techRole(title) {
  const role = roleOf(title);
  return role !== 'Hardware and manufacturing' && groupOf(role) === 'Tech and product' && !ELSEWHERE.test(title) ? role : null;
}
