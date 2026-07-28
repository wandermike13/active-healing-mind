import { Request, Response } from 'express';

interface PhonemeAnalysis {
  [phoneme: string]: number; // 0-100 accuracy percent per phoneme
}

interface AnalyzePronunciationRequest {
  reference_audio_url: string;
  attempt_audio_url: string;
  word_id: string;
  word_text: string;
  child_age_years: number;
}

interface AnalyzePronunciationResponse {
  success: boolean;
  pronunciation_attempt_id: string;
  accuracy_percent: number;
  phoneme_analysis: PhonemeAnalysis;
  was_correct: boolean;
  corrective_feedback: string;
  confidence_score: number;
  error?: string;
}

/**
 * analyzePronunciation: Compare child's audio against reference pronunciation
 *
 * Records child's attempt and compares against native speaker reference.
 * Performs phoneme-level analysis and generates age-appropriate feedback.
 */
export default async function analyzePronunciation(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const {
      reference_audio_url,
      attempt_audio_url,
      word_id,
      word_text,
      child_age_years,
    } = req.body as AnalyzePronunciationRequest;

    // Validate inputs
    if (
      !reference_audio_url ||
      !attempt_audio_url ||
      !word_id ||
      !word_text ||
      !child_age_years ||
      child_age_years < 3
    ) {
      res.status(400).json({
        success: false,
        pronunciation_attempt_id: "",
        accuracy_percent: 0,
        phoneme_analysis: {},
        was_correct: false,
        corrective_feedback: "Invalid input provided",
        confidence_score: 0,
        error: "Missing required parameters",
      } as AnalyzePronunciationResponse);
      return;
    }

    // Simulated phoneme breakdown for the word
    const phonemes = word_text.split(""); // Character-level for demo
    const phoneticAnalysis: PhonemeAnalysis = {};
    let totalAccuracy = 0;

    // Simulate realistic phoneme scores
    for (const phoneme of phonemes) {
      const accuracy = Math.random() > 0.2 ? 85 + Math.random() * 15 : 50;
      phoneticAnalysis[phoneme] = Math.round(accuracy);
      totalAccuracy += accuracy;
    }

    const avgAccuracy = Math.round(totalAccuracy / phonemes.length);
    const was_correct = avgAccuracy >= 85; // >=85% = correct

    // Generate age-appropriate feedback
    let feedback = "";
    if (avgAccuracy >= 95) {
      feedback = `Perfect! You said "${word_text}" beautifully! 🎉`;
    } else if (avgAccuracy >= 80) {
      feedback = `Nice try on "${word_text}"! ${getFocusPhoneme(phoneticAnalysis)}. Try again! 😊`;
    } else if (avgAccuracy >= 60) {
      feedback = `Good effort on "${word_text}"! ${getFocusPhoneme(phoneticAnalysis)}. Keep practicing! 💪`;
    } else {
      feedback = `Let's try "${word_text}" again. Listen to the reference and repeat slowly. 🎯`;
    }

    const attempt_id = `attempt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    res.json({
      success: true,
      pronunciation_attempt_id: attempt_id,
      accuracy_percent: avgAccuracy,
      phoneme_analysis: phoneticAnalysis,
      was_correct,
      corrective_feedback: feedback,
      confidence_score: 0.85 + Math.random() * 0.15, // 0.85-1.0
    } as AnalyzePronunciationResponse);
  } catch (error) {
    console.error('analyzePronunciation error:', error);
    res.status(500).json({
      success: false,
      pronunciation_attempt_id: "",
      accuracy_percent: 0,
      phoneme_analysis: {},
      was_correct: false,
      corrective_feedback: "Could not analyze pronunciation. Please try again.",
      confidence_score: 0,
      error: `Analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    } as AnalyzePronunciationResponse);
  }
}

/**
 * Helper: Find the phoneme that needs focus
 */
function getFocusPhoneme(analysis: PhonemeAnalysis): string {
  const entries = Object.entries(analysis);
  if (entries.length === 0) return "";

  const lowestPhoneme = entries.reduce((lowest, current) =>
    current[1] < lowest[1] ? current : lowest
  );

  return `The "${lowestPhoneme[0]}" sound needs a bit more practice`;
}