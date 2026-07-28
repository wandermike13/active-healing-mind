import { Request, Response } from 'express';

interface ProcessOcrImageRequest {
  file_uri: string;
  reading_session_id: string;
  story_id: string;
  child_age_years: number;
}

interface ProcessOcrImageResponse {
  success: boolean;
  session_id: string;
  ocr_text_extracted: string;
  ocr_accuracy_percent: number;
  words_read: string[];
  words_skipped: string[];
  word_confidence_map: Record<string, number>;
  error?: string;
}

/**
 * processOcrImage: Extract text from camera frame
 *
 * Takes a photo of a book page and extracts readable words for pronunciation coaching.
 */
export default async function processOcrImage(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { file_uri, reading_session_id, story_id, child_age_years } = req.body as ProcessOcrImageRequest;

    // Validate inputs
    if (!file_uri || !reading_session_id || !story_id || !child_age_years || child_age_years < 3) {
      res.status(400).json({
        success: false,
        session_id: reading_session_id || "",
        ocr_text_extracted: "",
        ocr_accuracy_percent: 0,
        words_read: [],
        words_skipped: [],
        word_confidence_map: {},
        error: "Invalid input: missing file_uri, session_id, story_id, or invalid age",
      } as ProcessOcrImageResponse);
      return;
    }

    // Simulated OCR results (in production, call Google Cloud Vision API)
    const simulatedOcrText =
      "Once upon a time, a little bear walked through the forest";
    const simulatedWords = [
      "once",
      "upon",
      "time",
      "little",
      "bear",
      "walked",
      "through",
      "forest",
    ];
    const simulatedConfidence: Record<string, number> = {
      once: 0.98,
      upon: 0.95,
      time: 0.91,
      little: 0.89,
      bear: 0.96,
      walked: 0.87,
      through: 0.85,
      forest: 0.92,
    };

    // Calculate average confidence as accuracy percentage
    const accuracyPercent = Math.round(
      (Object.values(simulatedConfidence).reduce((a, b) => a + b) /
        Object.values(simulatedConfidence).length) *
        100
    );

    // Age-appropriate word filtering
    let wordsRead = simulatedWords;
    let wordsSkipped: string[] = [];

    if (child_age_years <= 4) {
      // Ages 3-4: shorter words only (<=5 chars)
      wordsRead = simulatedWords.filter((w) => w.length <= 5);
      wordsSkipped = simulatedWords.filter((w) => w.length > 5);
    }

    res.json({
      success: true,
      session_id: reading_session_id,
      ocr_text_extracted: simulatedOcrText,
      ocr_accuracy_percent: accuracyPercent,
      words_read: wordsRead,
      words_skipped: wordsSkipped,
      word_confidence_map: simulatedConfidence,
    } as ProcessOcrImageResponse);
  } catch (error) {
    console.error('processOcrImage error:', error);
    res.status(500).json({
      success: false,
      session_id: "",
      ocr_text_extracted: "",
      ocr_accuracy_percent: 0,
      words_read: [],
      words_skipped: [],
      word_confidence_map: {},
      error: `OCR processing failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    } as ProcessOcrImageResponse);
  }
}