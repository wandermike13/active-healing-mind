import { Request, Response } from 'express';

interface GenerateCoachingFeedbackRequest {
  word: string;
  user_accuracy_percent: number;
  reference_accuracy_percent: number;
  child_age_years: number;
  reading_level: number; // 1-5
  problematic_phonemes: string[];
  session_word_count: number;
  session_success_rate: number; // 0-1
}

interface GenerateCoachingFeedbackResponse {
  success: boolean;
  feedback_text: string;
  encouragement_level: "celebratory" | "supportive" | "coaching" | "corrective";
  next_steps: string[];
  celebration_emoji: string;
  achievement_unlocked: string | null;
}

/**
 * generateCoachingFeedback: Create personalized, age-appropriate feedback
 *
 * Takes pronunciation performance and generates encouraging feedback
 * tailored to the child's age group and reading level.
 */
export default async function generateCoachingFeedback(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const {
      word,
      user_accuracy_percent,
      reference_accuracy_percent,
      child_age_years,
      reading_level,
      problematic_phonemes,
      session_word_count,
      session_success_rate,
    } = req.body as GenerateCoachingFeedbackRequest;

    // Validate inputs
    if (
      !word ||
      user_accuracy_percent === undefined ||
      !child_age_years ||
      !reading_level ||
      !Array.isArray(problematic_phonemes) ||
      session_word_count === undefined ||
      session_success_rate === undefined
    ) {
      res.status(400).json({
        success: false,
        feedback_text: "Invalid input provided",
        encouragement_level: "supportive",
        next_steps: [],
        celebration_emoji: "",
        achievement_unlocked: null,
      });
      return;
    }

    // Determine encouragement level
    let encouragement_level: "celebratory" | "supportive" | "coaching" | "corrective";
    let celebration_emoji = "";

    if (user_accuracy_percent >= 95) {
      encouragement_level = "celebratory";
      celebration_emoji = "🎉";
    } else if (user_accuracy_percent >= 80) {
      encouragement_level = "supportive";
      celebration_emoji = "😊";
    } else if (user_accuracy_percent >= 60) {
      encouragement_level = "coaching";
      celebration_emoji = "💪";
    } else {
      encouragement_level = "corrective";
      celebration_emoji = "🎯";
    }

    // Generate age-appropriate feedback
    const feedback = generateAgeBoundFeedback(
      word,
      user_accuracy_percent,
      child_age_years,
      reading_level,
      problematic_phonemes,
      encouragement_level
    );

    // Generate next steps
    const next_steps = generateNextSteps(
      word,
      user_accuracy_percent,
      problematic_phonemes,
      child_age_years
    );

    // Check for achievement unlock
    let achievement_unlocked: string | null = null;

    if (user_accuracy_percent === 100 && session_word_count >= 5) {
      achievement_unlocked = "perfect_reader";
    } else if (session_word_count >= 30) {
      achievement_unlocked = "marathon_reader";
    } else if (session_success_rate >= 0.9 && session_word_count >= 10) {
      achievement_unlocked = "consistency_champion";
    }

    res.json({
      success: true,
      feedback_text: feedback,
      encouragement_level,
      next_steps,
      celebration_emoji,
      achievement_unlocked,
    } as GenerateCoachingFeedbackResponse);
  } catch (error) {
    console.error('generateCoachingFeedback error:', error);
    res.status(500).json({
      success: false,
      feedback_text: "Great effort! Keep practicing.",
      encouragement_level: "supportive",
      next_steps: ["Try the next word"],
      celebration_emoji: "😊",
      achievement_unlocked: null,
    });
  }
}

/**
 * Generate feedback text tailored to child's age group
 */
function generateAgeBoundFeedback(
  word: string,
  accuracy: number,
  age: number,
  reading_level: number,
  problematic_phonemes: string[],
  level: string
): string {
  // Ages 3-4: Highly celebratory, emoji-heavy
  if (age <= 4) {
    if (accuracy >= 95) {
      return `WOW! You said "${word}" PERFECTLY! 🌟🌟🌟`;
    } else if (accuracy >= 80) {
      return `Great job on "${word}"! You're doing amazing! ⭐`;
    } else if (accuracy >= 60) {
      return `Good try on "${word}"! Let's try again! 🎵`;
    } else {
      return `Let's say "${word}" together one more time! 🎤`;
    }
  }

  // Ages 5-6: Balanced encouragement + gentle correction
  if (age <= 6) {
    if (accuracy >= 95) {
      return `Perfect pronunciation of "${word}"! You're a superstar! ⭐`;
    } else if (accuracy >= 80) {
      const focus =
        problematic_phonemes.length > 0
          ? ` The "${problematic_phonemes[0]}" sound could be a bit clearer.`
          : "";
      return `Nice job on "${word}"!${focus} Try once more! 😊`;
    } else if (accuracy >= 60) {
      return `Good try on "${word}"! Listen carefully to the example and repeat. You got this! 💪`;
    } else {
      return `Let's practice "${word}" together. Speak slowly and clearly. 🎯`;
    }
  }

  // Ages 7-8: More detailed guidance
  if (age <= 8) {
    if (accuracy >= 95) {
      return `Excellent pronunciation of "${word}"! Your diction is clear and confident. ⭐`;
    } else if (accuracy >= 80) {
      const focus =
        problematic_phonemes.length > 0
          ? ` Focus on the "${problematic_phonemes[0]}" sound — try exaggerating it slightly.`
          : "";
      return `Good work on "${word}"!${focus} Give it another try!`;
    } else if (accuracy >= 60) {
      return `You're on the right track with "${word}". ${problematic_phonemes.length > 0 ? `Pay special attention to: ${problematic_phonemes.join(", ")}.` : ""} Practice makes perfect!`;
    } else {
      return `"${word}" needs more focus. Slow down, pronounce each sound clearly, and try again.`;
    }
  }

  // Ages 9+: Detailed articulatory guidance
  if (accuracy >= 95) {
    return `Outstanding pronunciation of "${word}"! Your articulation is precise and natural. ⭐`;
  } else if (accuracy >= 80) {
    const focus =
      problematic_phonemes.length > 0
        ? `Phoneme(s) needing refinement: ${problematic_phonemes.join(", ")}. Review the reference recording.`
        : "";
    return `Very good pronunciation of "${word}"! ${focus}`;
  } else if (accuracy >= 60) {
    return `Good effort on "${word}". The following phonemes need improvement: ${problematic_phonemes.join(", ")}. Compare your recording with the reference and adjust.`;
  } else {
    return `"${word}" needs significant practice. Analyze each phoneme against the native speaker recording and drill the problem areas.`;
  }
}

/**
 * Generate specific next steps for child
 */
function generateNextSteps(
  word: string,
  accuracy: number,
  problematic_phonemes: string[],
  age: number
): string[] {
  const steps: string[] = [];

  if (accuracy >= 95) {
    steps.push(`Move on to the next word`);
    steps.push(`Celebrate your success! 🎉`);
  } else if (accuracy >= 80) {
    if (problematic_phonemes.length > 0) {
      steps.push(
        `Focus on the "${problematic_phonemes[0]}" sound in isolation`
      );
    }
    steps.push(`Try saying "${word}" again`);
    steps.push(`Move on if it feels comfortable`);
  } else if (accuracy >= 60) {
    if (problematic_phonemes.length > 0) {
      steps.push(`Listen to the reference recording again`);
      steps.push(
        `Practice: ${problematic_phonemes.map((p) => `"${p}" sound`).join(", ")}`
      );
    }
    steps.push(`Record yourself saying "${word}"`);
    steps.push(`Compare with the example`);
  } else {
    steps.push(`Listen to the native speaker recording carefully`);
    steps.push(`Speak slowly, one sound at a time`);
    steps.push(`Record and listen to yourself`);
    steps.push(`Try the whole word again`);
  }

  return steps;
}