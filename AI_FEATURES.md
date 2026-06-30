# AI-Powered Features Implementation

This document describes the AI-powered features integrated into **Nivora** — turning reports into resolutions — using Google's Gemini API.

## Implemented Features

### 1. AI Issue Analysis
- **Location**: `src/services/ai.ts` - `analyzeIssue()` function
- **Features**:
  - Automatic classification into correct category
  - Severity prediction (Low, Medium, High, Critical)
  - Concise issue summary generation
  - Keyword extraction with confidence scores
  - Department recommendation
  - Priority prediction
  - Spam/inappropriate content detection
  - Automatic tag generation
  - Confidence scores for all predictions

### 2. Image Analysis
- **Location**: `src/services/ai.ts` - `analyzeImage()` function
- **Features**:
  - Object detection for common issues (potholes, garbage, water leakage, etc.)
  - Confidence percentage for each detection
  - Severity estimation based on visual analysis
  - Summary of what's visible in the image

### 3. Duplicate Issue Detection
- **Location**: `src/services/ai.ts` - `detectDuplicates()` function
- **Features**:
  - Location-based filtering (within 500 meters)
  - Semantic similarity analysis using AI
  - Title and description comparison
  - Category matching
  - Distance calculation
  - Similarity scoring (0-1)

### 4. Smart Priority Score
- **Location**: `src/services/ai.ts` - `calculatePriorityScore()` function
- **Features**:
  - Dynamic scoring based on multiple factors:
    - Severity weight (0-40 points)
    - AI urgency prediction (0-20 points)
    - Verification count (0-20 points)
    - Upvotes (0-15 points)
    - Age bonus (0-5 points)
  - Final score normalized to 0-100

### 5. Community Verification System
- **Location**: `src/services/api.ts` - `verificationsApi`
- **Database Table**: `issue_verifications`
- **Features**:
  - Verify/Disagree functionality
  - Evidence upload support
  - Notes/comments for verifications
  - Prevention of duplicate voting
  - Verification percentage calculation
  - Community trust score display

### 6. Real-Time Status Timeline
- **Location**: `src/components/ai/Timeline.tsx`
- **Features**:
  - Visual timeline of issue status progression
  - Status nodes with icons
  - Progress line showing current status
  - Timestamps and notes for each status change
  - User attribution for status updates

### 7. Smart Search
- **Location**: `src/services/ai.ts` - `smartSearch()` function
- **Features**:
  - Natural language query interpretation
  - Semantic matching beyond keywords
  - Intent understanding
  - Fallback to basic keyword search if AI unavailable

### 8. Reusable UI Components
All AI-related components are located in `src/components/ai/`:

- **AIAnalysisCard**: Displays AI analysis results with confidence scores, keywords, tags, and department recommendations
- **PriorityBadge**: Visual badge showing priority level (Low, Medium, High, Critical) with score
- **VerificationCard**: Community verification interface with stats and user actions
- **ImageAnalysisPanel**: Visual display of image analysis results with detected objects
- **Timeline**: Real-time status timeline visualization

## Database Schema Extensions

### New Fields in `issues` table:
- `ai_summary` (text): AI-generated issue summary
- `ai_keywords` (jsonb): Extracted keywords with confidence scores
- `ai_confidence` (jsonb): Confidence scores for predictions
- `ai_department_recommendation` (text): Recommended department
- `ai_priority_prediction` (text): AI-predicted priority
- `ai_is_spam` (boolean): Spam detection flag
- `ai_tags` (jsonb): Auto-generated tags
- `ai_analyzed_at` (timestamptz): AI analysis timestamp
- `priority_score` (integer): Calculated priority score (0-100)
- `ai_image_analysis` (jsonb): Image analysis results

### New Table: `issue_verifications`
- `id` (uuid): Primary key
- `issue_id` (uuid): Reference to issues
- `user_id` (uuid): Reference to profiles
- `verification_type` (text): 'verify' or 'disagree'
- `evidence_url` (text): Optional evidence image
- `note` (text): Optional verification note
- `created_at` (timestamptz): Timestamp

## Integration Points

### Issue Submission Flow (`NewIssuePage.tsx`)
- AI analysis triggered on form blur or manual button click
- Auto-fills category and severity based on AI suggestions
- Duplicate detection with warning and options to join existing report
- Image analysis for uploaded images
- Priority score calculation before submission
- All AI data stored with the issue

### Issue Detail Page (`IssueDetailPage.tsx`)
- Priority badge display
- AI analysis card with all insights
- Image analysis panel for visual issues
- Community verification card with stats
- Real-time timeline showing status progression
- Verification/disagreement actions for users

## Environment Configuration

Add the following to your `.env` file:
```
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

## API Endpoints

### Verification API
- `verificationsApi.getByIssue(issueId)`: Get all verifications for an issue
- `verificationsApi.verify(issueId, userId, type, evidenceUrl?, note?)`: Verify or disagree
- `verificationsApi.getUserVerification(issueId, userId)`: Get user's verification
- `verificationsApi.getVerificationStats(issueId)`: Get verification statistics

### Duplicate Reports API
- `duplicateReportsApi.create(issueId, duplicateOfId, reportedBy)`: Report duplicate
- `duplicateReportsApi.getByIssue(issueId)`: Get duplicate reports for issue
- `duplicateReportsApi.updateStatus(id, status)`: Update duplicate status

## Usage Examples

### Running AI Analysis
```typescript
import { analyzeIssue } from '@/services/ai';

const analysis = await analyzeIssue(
  "Large pothole on Main Street",
  "There's a dangerous pothole near the intersection causing traffic issues",
  "pothole"
);

console.log(analysis.category); // "pothole"
console.log(analysis.severity); // "high"
console.log(analysis.summary); // "Dangerous pothole on Main Street..."
```

### Analyzing Images
```typescript
import { analyzeImage } from '@/services/ai';

const imageAnalysis = await analyzeImage("https://example.com/image.jpg");

console.log(imageAnalysis.detectedObjects);
// [{ object: "pothole", confidence: 0.95, severity: "high" }]
```

### Detecting Duplicates
```typescript
import { detectDuplicates } from '@/services/ai';

const duplicates = await detectDuplicates(
  title,
  description,
  latitude,
  longitude,
  category,
  existingIssues
);

console.log(duplicates);
// [{ issue: {...}, similarity: 0.85, distance: 0.2 }]
```

## Remaining Work

### Map Enhancements (Pending)
- Marker clustering for dense areas
- Colored markers by status
- Heatmap visualization of issue density
- Current location display
- Nearby issues filtering
- Enhanced marker popups

## Testing

To test the AI features:
1. Set up your Gemini API key in `.env`
2. Run the development server: `npm run dev`
3. Navigate to "Report an Issue"
4. Fill in the form and click "Analyze with AI"
5. View the AI analysis results
6. Submit the issue and view the detail page
7. Test verification, timeline, and priority badge display

## Notes

- AI features gracefully degrade if the API key is not configured
- All AI calls have error handling and fallback mechanisms
- The system uses Gemini 1.5 Flash for fast, cost-effective analysis
- Image analysis supports common image formats (JPEG, PNG, etc.)
- Duplicate detection uses both location and semantic similarity
