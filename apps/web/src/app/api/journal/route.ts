import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { entry, rawEntry, mood, title } = body;
    const journalText = (entry || rawEntry || '').trim();

    if (!journalText) {
      return Response.json(
        { error: 'Please write a journal entry to analyze.' },
        { status: 400 }
      );
    }

    // Check if API key is configured
    if (!process.env.GEMINI_API_KEY) {
      console.warn('GEMINI_API_KEY is not set. Returning comforting mock journal response.');
      return Response.json({
        reflection:
          'Thank you for sharing your thoughts today. It sounds like you navigated a lot of emotional weight, but writing it down shows real awareness. Be gentle with yourself tonight.',
        emotionalThemes: ['Emotional Processing', 'Need for Rest', 'Daily Stress'],
        groundedInsight:
          'Remember that a challenging day does not equal a failing life. Give yourself credit for showing up and making space to reflect.',
        microAction:
          'Put your phone down, roll your shoulders back three times, and take three deep breaths before sleeping.',
        promptForTomorrow: 'What is one kind thing you can do for yourself tomorrow morning?',
      });
    }

    const prompt = `
      You are Anxie AI, a compassionate, warm, and deeply intuitive personal journaling companion and emotional guide.
      
      The user is writing their daily personal journal reflection.
      ${title ? `Journal Title: "${title}"` : ''}
      ${mood ? `User's Check-in Mood: ${mood}` : ''}

      User's Daily Journal Entry:
      "${journalText}"

      Your task is to analyze this journal entry as a wise, caring companion:
      1. reflection: Speak directly to the user in a warm, empathetic tone (2-4 sentences). Reflect back what you heard in their day, validating their feelings without toxic positivity or patronizing language. Make them feel truly seen and understood.
      2. emotionalThemes: Identify 2 to 4 key emotional themes or patterns present in their entry (e.g., "Work Pressure", "Self-Criticism", "Need for Boundaries", "Hidden Win", "Physical Exhaustion", "Gratitude", "Overthinking", "Relationship Care").
      3. groundedInsight: A grounding, supportive takeaway or balanced perspective to help them decompress, let go of lingering anxiety, and find peace for the evening.
      4. microAction: A gentle, practical physical or somatic micro-action they can do right now (e.g. drinking cold water, un-tensing their jaw, putting on soft music, taking slow breaths).
      5. promptForTomorrow: A gentle, open-ended reflection question to inspire self-compassion or clarity for tomorrow.
    `;

    const google = createGoogleGenerativeAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const result = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: z.object({
        reflection: z
          .string()
          .describe('An empathetic, validating reflection on the user\'s day and feelings.'),
        emotionalThemes: z
          .array(z.string())
          .describe('2 to 4 emotional themes or patterns identified in the entry.'),
        groundedInsight: z
          .string()
          .describe('A supportive, grounding perspective or wisdom to carry forward.'),
        microAction: z
          .string()
          .describe('A simple, immediate somatic or grounding action to relax right now.'),
        promptForTomorrow: z
          .string()
          .describe('A gentle question or prompt for tomorrow to encourage self-compassion.'),
      }),
      prompt,
    });

    return Response.json(result.object);
  } catch (error: any) {
    console.error('Error in AI journal companion endpoint:', error);
    return Response.json(
      {
        reflection:
          'Thank you for writing down your feelings today. Whatever you faced, you made it through, and taking time to write is a profound act of self-care.',
        emotionalThemes: ['Emotional Reflection', 'Self-Care', 'Daily Decompression'],
        groundedInsight:
          'Thoughts and difficult moments pass. Allow yourself to rest and recharge tonight.',
        microAction:
          'Take three slow, deep breaths and soften any tension in your neck and shoulders.',
        promptForTomorrow: 'What is one thing you can look forward to tomorrow?',
      },
      { status: 200 }
    );
  }
}

export const runtime = 'nodejs';
