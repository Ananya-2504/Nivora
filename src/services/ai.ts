import { GoogleGenerativeAI } from '@google/generative-ai';
import type { IssueCategory, IssueSeverity } from '@/types';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash-001'];
const MAX_ATTEMPTS_PER_MODEL = 2;
const RETRY_BASE_DELAY_MS = 1500;

type GenerateContentInput = string | (string | { inlineData: { data: string; mimeType: string } })[];

// AI features enabled with updated model names
const AI_ENABLED = true;

if (!API_KEY && AI_ENABLED) {
  console.warn('Gemini API key not found. AI features will be disabled.');
}

const genAI = API_KEY && AI_ENABLED ? new GoogleGenerativeAI(API_KEY) : null;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiError(error: unknown): boolean {
  const status = (error as { status?: number })?.status;
  if (status === 429 || status === 500 || status === 503) return true;
  const message = error instanceof Error ? error.message : String(error);
  return /503|429|high demand|quota|unavailable/i.test(message);
}

async function generateContentWithFallback(content: GenerateContentInput): Promise<string> {
  if (!genAI) {
    throw new Error('Gemini AI not initialized');
  }

  let lastError: unknown;

  for (const modelName of GEMINI_FALLBACK_MODELS) {
    const model = genAI.getGenerativeModel({ model: modelName });

    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_MODEL; attempt++) {
      try {
        const result = await model.generateContent(content);
        return result.response.text();
      } catch (error) {
        lastError = error;

        if (!isRetryableGeminiError(error)) {
          throw error;
        }

        const isLastAttemptOnModel = attempt === MAX_ATTEMPTS_PER_MODEL - 1;
        const isLastModel = modelName === GEMINI_FALLBACK_MODELS[GEMINI_FALLBACK_MODELS.length - 1];

        if (isLastAttemptOnModel) {
          if (!isLastModel) {
            console.warn(`Gemini model ${modelName} unavailable, trying fallback...`);
          }
          break;
        }

        await sleep(RETRY_BASE_DELAY_MS * (attempt + 1));
      }
    }
  }

  throw lastError;
}

function parseJsonFromText<T>(text: string): T {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON found in AI response');
  }
  return JSON.parse(jsonMatch[0]) as T;
}

export interface AIAnalysisResult {
  category: IssueCategory;
  severity: IssueSeverity;
  summary: string;
  keywords: Record<string, number>;
  confidence: Record<string, number>;
  departmentRecommendation: string;
  priorityPrediction: IssueSeverity;
  isSpam: boolean;
  tags: string[];
}

export interface ImageAnalysisResult {
  detectedObjects: Array<{
    object: string;
    confidence: number;
    severity: IssueSeverity;
  }>;
  summary: string;
}

export async function analyzeIssue(
  title: string,
  description: string,
  category?: string
): Promise<AIAnalysisResult | null> {
  if (!genAI) {
    console.warn('Gemini AI not initialized');
    return null;
  }

  try {
    const prompt = `Analyze this community issue report and provide structured JSON output:

Title: ${title}
Description: ${description}
Current Category: ${category || 'Not specified'}

Provide a JSON response with the following structure:
{
  "category": "one of: road_damage, pothole, garbage, water_leakage, streetlight, drainage, illegal_dumping, traffic_signal, tree_fallen, others",
  "severity": "one of: low, medium, high, critical",
  "summary": "concise 2-3 sentence summary of the issue",
  "keywords": {"keyword1": 0.9, "keyword2": 0.8} (top 5 relevant keywords with confidence scores 0-1),
  "confidence": {
    "category": 0.95,
    "severity": 0.9,
    "summary": 0.85
  } (confidence scores 0-1 for each prediction),
  "departmentRecommendation": "name of the responsible government department",
  "priorityPrediction": "one of: low, medium, high, critical",
  "isSpam": false,
  "tags": ["tag1", "tag2", "tag3"] (relevant tags for the issue)
}

Consider:
- Safety implications
- Urgency based on description
- Appropriate government department
- Whether the report appears to be spam or inappropriate
- Relevant keywords for search and categorization`;

    const text = await generateContentWithFallback(prompt);
    return parseJsonFromText<AIAnalysisResult>(text);
  } catch (error) {
    console.error('Error analyzing issue with AI:', error);
    return null;
  }
}

export async function analyzeImage(imageUrl: string): Promise<ImageAnalysisResult | null> {
  if (!genAI) {
    console.warn('Gemini AI not initialized');
    return null;
  }

  try {
    // Fetch image data
    const imageResponse = await fetch(imageUrl);
    const blob = await imageResponse.blob();
    const base64 = await blobToBase64(blob);

    const prompt = `Analyze this image of a community issue. Detect objects such as:
- Pothole
- Garbage
- Water leakage
- Damaged road
- Broken streetlight
- Overflowing drain
- Fallen tree
- Construction debris
- Traffic signal damage

Provide a JSON response with the following structure:
{
  "detectedObjects": [
    {
      "object": "name of detected object",
      "confidence": 0.95 (confidence score 0-1),
      "severity": "low, medium, high, or critical based on the detected issue"
    }
  ],
  "summary": "brief description of what is visible in the image"
}

If no issues are detected, return an empty detectedObjects array.`;

    const imagePart = {
      inlineData: {
        data: base64,
        mimeType: blob.type || 'image/jpeg'
      }
    };

    const text = await generateContentWithFallback([prompt, imagePart]);
    return parseJsonFromText<ImageAnalysisResult>(text);
  } catch (error) {
    console.error('Error analyzing image with AI:', error);
    return null;
  }
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function detectDuplicates(
  title: string,
  description: string,
  latitude: number,
  longitude: number,
  category: string,
  existingIssues: Array<{
    id: string;
    title: string;
    description: string | null;
    latitude: number | null;
    longitude: number | null;
    category: string;
  }>
): Promise<Array<{ issue: typeof existingIssues[0]; similarity: number; distance: number }>> {
  if (!genAI) {
    return [];
  }

  try {
    // Filter issues within 500 meters
    const nearbyIssues = existingIssues.filter(issue => {
      if (!issue.latitude || !issue.longitude) return false;
      const distance = calculateDistance(latitude, longitude, issue.latitude, issue.longitude);
      return distance <= 0.5; // 500 meters
    });

    if (nearbyIssues.length === 0) {
      return [];
    }

    // Use AI to find semantic similarities
    const prompt = `Compare this new issue with existing issues and identify potential duplicates:

New Issue:
Title: ${title}
Description: ${description}
Category: ${category}

Existing Issues:
${nearbyIssues.map((issue, idx) => `
${idx + 1}. ID: ${issue.id}
   Title: ${issue.title}
   Description: ${issue.description || 'N/A'}
   Category: ${issue.category}
`).join('\n')}

Provide a JSON response with the following structure:
{
  "duplicates": [
    {
      "issueId": "issue ID from the list above",
      "similarity": 0.85 (similarity score 0-1 based on title and description),
      "reason": "brief explanation of why these might be duplicates"
    }
  ]
}

Only include issues with similarity > 0.6 (60% similar).`;

    const text = await generateContentWithFallback(prompt);
    const aiResult = parseJsonFromText<{ duplicates?: Array<{ issueId: string; similarity: number }> }>(text);
    
    // Map back to full issue objects with distance
    return (aiResult.duplicates || []).map((dup: any) => {
      const issue = nearbyIssues.find(i => i.id === dup.issueId);
      if (!issue) return null;
      
      const distance = calculateDistance(
        latitude, 
        longitude, 
        issue.latitude || 0, 
        issue.longitude || 0
      );
      
      return {
        issue,
        similarity: dup.similarity,
        distance
      };
    }).filter(Boolean);
  } catch (error) {
    console.error('Error detecting duplicates:', error);
    return [];
  }
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

export async function smartSearch(
  query: string,
  issues: Array<{
    id: string;
    title: string;
    description: string | null;
    category: string;
    status: string;
  }>
): Promise<string[]> {
  if (!genAI) {
    // Fallback to basic keyword search
    const lowerQuery = query.toLowerCase();
    return issues
      .filter(issue => 
        issue.title.toLowerCase().includes(lowerQuery) ||
        (issue.description && issue.description.toLowerCase().includes(lowerQuery)) ||
        issue.category.toLowerCase().includes(lowerQuery)
      )
      .map(issue => issue.id);
  }

  try {
    const prompt = `Interpret this natural language search query and return matching issue IDs:

Search Query: "${query}"

Available Issues:
${issues.map(issue => 
  `${issue.id}: ${issue.title} - ${issue.description || 'No description'} - Category: ${issue.category} - Status: ${issue.status}`
).join('\n')}

Provide a JSON response with the following structure:
{
  "matchedIds": ["id1", "id2", "id3"],
  "interpretation": "how you interpreted the search query"
}

Return only relevant issue IDs based on the search intent. If no issues match, return an empty array.`;

    const text = await generateContentWithFallback(prompt);
    const aiResult = parseJsonFromText<{ matchedIds?: string[] }>(text);
    return aiResult.matchedIds || [];
  } catch (error) {
    console.error('Error in smart search:', error);
    // Fallback to basic search
    const lowerQuery = query.toLowerCase();
    return issues
      .filter(issue => 
        issue.title.toLowerCase().includes(lowerQuery) ||
        (issue.description && issue.description.toLowerCase().includes(lowerQuery))
      )
      .map(issue => issue.id);
  }
}

export function calculatePriorityScore(
  severity: IssueSeverity,
  verificationCount: number,
  upvotes: number,
  ageInHours: number,
  aiUrgency: IssueSeverity
): number {
  const severityWeights = { low: 1, medium: 2, high: 3, critical: 4 };
  const urgencyWeights = { low: 1, medium: 2, high: 3, critical: 4 };
  
  let score = 0;
  
  // Base score from severity (0-40)
  score += severityWeights[severity] * 10;
  
  // AI urgency prediction (0-20)
  score += urgencyWeights[aiUrgency] * 5;
  
  // Verification count (0-20)
  score += Math.min(verificationCount * 2, 20);
  
  // Upvotes (0-15)
  score += Math.min(upvotes * 1.5, 15);
  
  // Age penalty (older issues get slightly higher priority if unresolved)
  const ageBonus = Math.min(Math.floor(ageInHours / 24) * 2, 5);
  score += ageBonus;
  
  return Math.min(Math.round(score), 100);
}
