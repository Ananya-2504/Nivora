import type { Department, IssueCategory } from '@/types';

const CATEGORY_DEPARTMENT_MAP: Record<IssueCategory, string[]> = {
  road_damage: ['Public Works', 'Traffic Department'],
  pothole: ['Public Works'],
  garbage: ['Waste Management'],
  water_leakage: ['Water Department'],
  streetlight: ['Electricity Department'],
  drainage: ['Public Works', 'Water Department'],
  illegal_dumping: ['Waste Management'],
  traffic_signal: ['Traffic Department'],
  tree_fallen: ['Parks & Recreation'],
  others: [],
};

/** Words that cause false matches (e.g. every dept name contains "department") */
const STOPWORDS = new Set([
  'department',
  'dept',
  'municipal',
  'municipality',
  'city',
  'county',
  'government',
  'local',
  'authority',
  'board',
  'office',
  'services',
  'service',
]);

const CATEGORY_KEYWORDS: Record<IssueCategory, string[]> = {
  road_damage: ['road', 'pavement', 'asphalt', 'street'],
  pothole: ['pothole', 'road', 'pavement'],
  garbage: ['garbage', 'trash', 'waste', 'litter'],
  water_leakage: ['water', 'leak', 'pipe', 'sewer'],
  streetlight: ['streetlight', 'street light', 'lamp', 'electrical', 'electricity'],
  drainage: ['drain', 'drainage', 'sewer', 'stormwater', 'flood', 'overflow'],
  illegal_dumping: ['dumping', 'waste', 'garbage', 'debris'],
  traffic_signal: ['traffic', 'signal', 'intersection'],
  tree_fallen: ['tree', 'branch', 'park', 'fallen'],
  others: [],
};

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
}

function scoreDepartmentForCategory(dept: Department, category: IssueCategory): number {
  const keywords = CATEGORY_KEYWORDS[category] || [];
  const name = normalize(dept.name);
  const desc = dept.description ? normalize(dept.description) : '';
  const text = `${name} ${desc}`;

  return keywords.reduce((score, keyword) => {
    const normalized = normalize(keyword);
    return text.includes(normalized) ? score + 1 : score;
  }, 0);
}

export function matchDepartment(
  aiRecommendation: string | null | undefined,
  category: IssueCategory,
  departments: Department[]
): Department | null {
  if (!departments.length) return null;

  // 1. Strong AI match — full department name appears in recommendation (or vice versa)
  if (aiRecommendation) {
    const rec = normalize(aiRecommendation);
    const strongMatch = departments.find((dept) => {
      const name = normalize(dept.name);
      return rec.includes(name) || name.includes(rec);
    });
    if (strongMatch) return strongMatch;
  }

  // 2. Category defaults — reliable mapping (drainage → Public Works, etc.)
  for (const candidate of CATEGORY_DEPARTMENT_MAP[category] || []) {
    const match = departments.find((dept) => dept.name === candidate);
    if (match) return match;
  }

  // 3. Keyword match from category against department name/description
  const keywordScored = departments
    .map((dept) => ({ dept, score: scoreDepartmentForCategory(dept, category) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (keywordScored.length > 0) {
    return keywordScored[0].dept;
  }

  // 4. Weak AI keyword match — meaningful words only (never "department")
  if (aiRecommendation) {
    const rec = normalize(aiRecommendation);
    const words = rec.split(/\s+/).filter((w) => w.length > 3 && !STOPWORDS.has(w));

    const aiKeywordMatch = departments.find((dept) => {
      const name = normalize(dept.name);
      const desc = dept.description ? normalize(dept.description) : '';
      return words.some((word) => name.includes(word) || desc.includes(word));
    });

    if (aiKeywordMatch) return aiKeywordMatch;
  }

  return null;
}
