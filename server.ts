// import { createServer as createHttpsServer } from 'node:https';
// import { createServer as createHttpServer } from 'node:http';
// import 'dotenv/config';
// import express, { type Request, type Response } from 'express';
// import fs from 'fs';
// import path from 'path';
// import { fileURLToPath } from 'url';
// import { GoogleGenAI, Type } from '@google/genai';

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// const PORT = Number(process.env.PORT || 3000);
// const ALLOWED_LANGUAGES = new Set(['Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam']);
// const ALLOWED_AUDIO_MIME_TYPES = new Set([
//   'audio/webm',
//   'audio/ogg',
//   'audio/mp4',
//   'audio/wav',
//   'audio/mpeg',
//   'audio/mp3',
//   'audio/aac',
//   'audio/flac',
// ]);

// const BARRIER_CATEGORIES = [
//   'Transportation Difficulty',
//   'Financial Constraints',
//   'Appointment Unavailability',
//   'Lack of Awareness',
//   'Health-related Difficulty',
//   'Other',
// ];

// const SARVAM_LANG_CODES: Record<string, string> = {
//   English: 'en-IN',
//   Tamil: 'ta-IN',
//   Hindi: 'hi-IN',
//   Telugu: 'te-IN',
//   Malayalam: 'ml-IN',
// };

// function isConfiguredSecret(val: string | undefined, placeholders: string[] = []): boolean {
//   if (!val) return false;
//   const trimmed = val.trim();
//   if (!trimmed) return false;
//   return !placeholders.includes(trimmed);
// }

// function getConfiguredProviders() {
//   const geminiConfigured = isConfiguredSecret(process.env.GEMINI_API_KEY, ['MY_GEMINI_API_KEY']);
//   const sarvamConfigured = isConfiguredSecret(process.env.SARVAM_API_KEY, ['MY_SARVAM_API_KEY']);
//   return {
//     geminiConfigured,
//     sarvamConfigured,
//     liveAvailable: geminiConfigured || sarvamConfigured,
//   };
// }

// function getGeminiClient(): GoogleGenAI {
//   const apiKey = process.env.GEMINI_API_KEY;
//   if (!isConfiguredSecret(apiKey, ['MY_GEMINI_API_KEY'])) {
//     throw Object.assign(
//       new Error('Live AI credentials (GEMINI_API_KEY) are not configured. Switch to Demo Mode or configure credentials.'),
//       { statusCode: 503, errorCode: 'NO_CREDENTIALS' }
//     );
//   }
//   return new GoogleGenAI({
//     apiKey: apiKey!.trim(),
//     apiVersion: 'v1beta',
//     httpOptions: {
//       headers: {
//         'User-Agent': 'aistudio-build',
//       },
//     },
//   });
// }

// function normalizeAudioMimeType(raw: unknown): string | null {
//   if (typeof raw !== 'string') return null;
//   const base = raw.split(';')[0].trim().toLowerCase();
//   if (base === 'audio/x-wav') return 'audio/wav';
//   if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
//   return ALLOWED_AUDIO_MIME_TYPES.has(base) ? base : null;
// }

// function extractErrorDetails(err: unknown): { status: number; message: string; code: string } {
//   if (err && typeof err === 'object') {
//     const anyErr = err as { statusCode?: number; status?: number; message?: string; errorCode?: string };
//     const status = anyErr.statusCode || anyErr.status || 500;
//     let message = anyErr.message || 'Voice service request failed.';
//     // Unwrap nested JSON error messages from SDK responses if present
//     try {
//       const parsed = JSON.parse(message) as { error?: { message?: string; code?: number } };
//       if (parsed?.error?.message) {
//         message = parsed.error.message;
//       }
//     } catch {
//       // keep raw message
//     }
//     const safeStatus = status >= 400 && status < 600 ? status : 500;
//     const code =
//       anyErr.errorCode ||
//       (safeStatus === 429 || /quota|resource_exhausted/i.test(message)
//         ? 'QUOTA_EXCEEDED'
//         : safeStatus === 503 && /not configured|credentials/i.test(message)
//         ? 'NO_CREDENTIALS'
//         : 'UPSTREAM_ERROR');
//     return { status: safeStatus, message, code };
//   }
//   return { status: 500, message: 'Voice service request failed.', code: 'UPSTREAM_ERROR' };
// }

// async function sleep(ms: number): Promise<void> {
//   return new Promise((resolve) => setTimeout(resolve, ms));
// }

// async function withModelFallback<T>(
//   models: string[],
//   fn: (model: string) => Promise<T>
// ): Promise<T> {
//   let lastError: unknown;
//   for (const model of models) {
//     for (let attempt = 0; attempt < 2; attempt++) {
//       try {
//         return await fn(model);
//       } catch (err) {
//         lastError = err;
//         const { status } = extractErrorDetails(err);
//         // On 404 (model unavailable in this API/region) or 400, immediately try next model
//         if (status === 404 || status === 400) {
//           break;
//         }
//         // On transient 429/503, brief backoff retry once before moving to next model
//         if ((status === 503 || status === 429) && attempt === 0) {
//           await sleep(450);
//           continue;
//         }
//         break;
//       }
//     }
//   }
//   throw lastError;
// }

// async function transcribeWithSarvam(
//   audioBase64: string,
//   mimeType: string,
//   language: string
// ): Promise<string> {
//   const sarvamKey = process.env.SARVAM_API_KEY?.trim();
//   if (!isConfiguredSecret(sarvamKey, ['MY_SARVAM_API_KEY'])) {
//     throw Object.assign(new Error('SARVAM_API_KEY not configured'), { statusCode: 503, errorCode: 'NO_CREDENTIALS' });
//   }

//   const audioBytes = Buffer.from(audioBase64, 'base64');
//   const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
//   const sttModel = (process.env.SARVAM_STT_MODEL || 'saaras:v2.5').trim();
//   const formData = new FormData();
//   formData.append('file', new Blob([audioBytes], { type: mimeType }), `recording.${ext}`);
//   formData.append('model', sttModel);
//   formData.append('language_code', SARVAM_LANG_CODES[language] || 'en-IN');

//   const response = await fetch('https://api.sarvam.ai/speech-to-text', {
//     method: 'POST',
//     headers: {
//       'api-subscription-key': sarvamKey!,
//     },
//     body: formData,
//     signal: AbortSignal.timeout(12000),
//   });

//   if (!response.ok) {
//     const errText = await response.text().catch(() => 'Sarvam STT request failed.');
//     throw Object.assign(new Error(errText || 'Sarvam STT failed'), { statusCode: response.status });
//   }

//   const data = (await response.json()) as { transcript?: string };
//   return (data.transcript || '').trim();
// }

// async function ttsWithSarvam(text: string, language: string): Promise<string> {
//   const sarvamKey = process.env.SARVAM_API_KEY?.trim();
//   if (!isConfiguredSecret(sarvamKey, ['MY_SARVAM_API_KEY'])) {
//     throw Object.assign(new Error('SARVAM_API_KEY not configured'), { statusCode: 503, errorCode: 'NO_CREDENTIALS' });
//   }

//   const response = await fetch('https://api.sarvam.ai/text-to-speech', {
//     method: 'POST',
//     headers: {
//       'Content-Type': 'application/json',
//       'api-subscription-key': sarvamKey!,
//     },
//     body: JSON.stringify({
//       inputs: [text.slice(0, 500)],
//       target_language_code: SARVAM_LANG_CODES[language] || 'en-IN',
//       speaker: 'anushka',
//       model: (process.env.SARVAM_TTS_MODEL || 'bulbul:v2').trim(),
//       enable_preprocessing: true,
//     }),
//     signal: AbortSignal.timeout(12000),
//   });

//   if (!response.ok) {
//     const errText = await response.text().catch(() => 'Sarvam TTS request failed.');
//     throw Object.assign(new Error(errText || 'Sarvam TTS failed'), { statusCode: response.status });
//   }

//   const data = (await response.json()) as { audios?: string[] };
//   const audioBase64 = data.audios?.[0];
//   if (!audioBase64) {
//     throw Object.assign(new Error('Sarvam Bulbul returned empty audio.'), { statusCode: 502 });
//   }
//   return audioBase64;
// }

// async function startServer() {
//   const app = express();
//   app.use(express.json({ limit: '12mb' }));

//   app.get('/api/voice/status', (_req: Request, res: Response) => {
//     res.json({
//       ...getConfiguredProviders(),
//       models: {
//         geminiStt: (process.env.GEMINI_STT_MODEL || 'gemini-3.5-transcribe').trim(),
//         geminiReasoning: (process.env.GEMINI_REASONING_MODEL || 'gemini-4-hydrogen').trim(),
//         geminiTts: (process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts').trim(),
//         sarvamStt: (process.env.SARVAM_STT_MODEL || 'saaras:v2.5').trim(),
//         sarvamTts: (process.env.SARVAM_TTS_MODEL || 'bulbul:v2').trim(),
//       },
//     });
//   });

//   app.post('/api/voice/transcribe', async (req: Request, res: Response) => {
//     try {
//       const { audioBase64, mimeType, language } = req.body ?? {};
//       if (typeof audioBase64 !== 'string' || audioBase64.length < 16) {
//         res.status(400).json({ error: 'Recorded audio payload is missing or empty.', code: 'BAD_REQUEST' });
//         return;
//       }
//       const normalizedMime = normalizeAudioMimeType(mimeType);
//       if (!normalizedMime) {
//         res.status(400).json({ error: 'Unsupported audio MIME type.', code: 'BAD_REQUEST' });
//         return;
//       }
//       const safeLanguage =
//         typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'English';

//       const providers = getConfiguredProviders();
//       if (!providers.liveAvailable) {
//         res.status(503).json({
//           error: 'No Live AI speech credentials (SARVAM_API_KEY or GEMINI_API_KEY) are configured. Switch to Demo Mode or configure credentials.',
//           code: 'NO_CREDENTIALS',
//         });
//         return;
//       }

//       if (providers.sarvamConfigured) {
//         try {
//           const transcript = await transcribeWithSarvam(audioBase64, normalizedMime, safeLanguage);
//           res.json({ transcript, provider: 'Sarvam Saaras' });
//           return;
//         } catch (sarvamErr) {
//           if (!providers.geminiConfigured) {
//             throw sarvamErr;
//           }
//         }
//       }

//       const ai = getGeminiClient();
//       const configuredSttModel = (process.env.GEMINI_STT_MODEL || 'gemini-3.5-transcribe').trim();
//       const sttModels = Array.from(
//         new Set([configuredSttModel, 'gemini-3.5-transcribe', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'])
//       );
//       const response = await withModelFallback(
//         sttModels,
//         (model) =>
//           ai.models.generateContent({
//             model,
//             contents: {
//               parts: [
//                 {
//                   inlineData: {
//                     mimeType: normalizedMime,
//                     data: audioBase64,
//                   },
//                 },
//                 {
//                   text: `Transcribe the spoken speech in this audio clip accurately. The speaker is likely speaking in ${safeLanguage} or mixing English and ${safeLanguage}. Return ONLY the exact spoken words as plain text with no extra commentary. If the audio is silent or contains no recognizable speech, return an empty string.`,
//                 },
//               ],
//             },
//           })
//       );

//       const transcript = (response.text || '').trim();
//       res.json({ transcript, provider: 'Gemini STT' });
//     } catch (err) {
//       const { status, message, code } = extractErrorDetails(err);
//       res.status(status).json({ error: message, code });
//     }
//   });

//   const ttsCache = new Map<string, { audioBase64: string; mimeType: string; provider: string }>();
//   const setTtsCache = (key: string, val: { audioBase64: string; mimeType: string; provider: string }) => {
//     if (ttsCache.size >= 100) {
//       const oldestKey = ttsCache.keys().next().value;
//       if (oldestKey) ttsCache.delete(oldestKey);
//     }
//     ttsCache.set(key, val);
//   };

//   app.post('/api/voice/tts', async (req: Request, res: Response) => {
//     try {
//       const { text, language } = req.body ?? {};
//       if (typeof text !== 'string' || !text.trim() || text.length > 2000) {
//         res.status(400).json({ error: 'Text must be a non-empty string under 2000 characters.', code: 'BAD_REQUEST' });
//         return;
//       }
//       const safeLanguage =
//         typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'English';
//       const normalizedText = text.trim();
//       const cacheKey = `${safeLanguage}::${normalizedText}`;

//       const providers = getConfiguredProviders();
//       if (!providers.liveAvailable) {
//         res.status(503).json({
//           error: 'No Live AI TTS credentials (SARVAM_API_KEY or GEMINI_API_KEY) are configured.',
//           code: 'NO_CREDENTIALS',
//         });
//         return;
//       }

//       const cached = ttsCache.get(cacheKey);
//       if (cached) {
//         res.json(cached);
//         return;
//       }

//       if (providers.sarvamConfigured) {
//         try {
//           const audioBase64 = await ttsWithSarvam(normalizedText, safeLanguage);
//           const payload = { audioBase64, mimeType: 'audio/wav', provider: 'Sarvam Bulbul' };
//           setTtsCache(cacheKey, payload);
//           res.json(payload);
//           return;
//         } catch (sarvamErr) {
//           if (!providers.geminiConfigured) {
//             throw sarvamErr;
//           }
//         }
//       }

//       const ai = getGeminiClient();
//       const configuredTtsModel = (process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts').trim();
//       const ttsModels = Array.from(new Set([configuredTtsModel, 'gemini-3.8-flash-lite-tts']));
//       const response = await withModelFallback(
//         ttsModels,
//         (model) =>
//           ai.models.generateContent({
//             model,
//             contents: [
//               {
//                 role: 'user',
//                 parts: [
//                   {
//                     text: normalizedText,
//                     speechMetadata: {
//                       style: 'Warm, calm, empathetic healthcare coordinator speaking clearly',
//                     },
//                   },
//                 ],
//               },
//             ],
//             config: {
//               responseModalities: ['AUDIO'],
//               speechConfig: {
//                 voiceConfig: {
//                   prebuiltVoiceConfig: { voiceName: 'Kore' },
//                 },
//               },
//             },
//           })
//       );

//       const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
//       if (!base64Audio) {
//         res.status(502).json({ error: 'TTS model did not return audio data.', code: 'UPSTREAM_ERROR' });
//         return;
//       }

//       const payload = { audioBase64: base64Audio, mimeType: 'audio/wav', provider: 'Gemini TTS' };
//       setTtsCache(cacheKey, payload);
//       res.json(payload);
//     } catch (err) {
//       const { status, message, code } = extractErrorDetails(err);
//       res.status(status).json({ error: message, code });
//     }
//   });

//   app.post('/api/voice/reason', async (req: Request, res: Response) => {
//     try {
//       const {
//         stage,
//         patientInput,
//         language,
//         patientName,
//         phc,
//         hospital,
//         specialty,
//         pendingBarrier,
//       } = req.body ?? {};

//       if (typeof patientInput !== 'string' || !patientInput.trim() || patientInput.length > 1000) {
//         res.status(400).json({ error: 'Patient input is required.', code: 'BAD_REQUEST' });
//         return;
//       }

//       const safeLanguage =
//         typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'English';
//       const safeStage = typeof stage === 'string' ? stage : 'GREETING_VISIT_CHECK';

//       const ai = getGeminiClient();
//       const prompt = `
// You are ThodarCare, an empathetic healthcare referral follow-up voice assistant calling a patient on behalf of their Primary Health Centre.
// Context:
// - Patient Name: ${String(patientName || 'Patient')}
// - Referring PHC: ${String(phc || 'Primary Health Centre')}
// - Destination Hospital: ${String(hospital || 'District Hospital')}
// - Specialty: ${String(specialty || 'Specialist')}
// - Current Conversation Stage: ${safeStage}
// - Pending Barrier Being Confirmed: ${pendingBarrier ? String(pendingBarrier) : 'None'}
// - Preferred Language for AI Reply: ${safeLanguage}
// - Patient Said: "${patientInput.trim()}"

// State Machine Rules:
// 1. If stage is GREETING_VISIT_CHECK or REPEAT_UNCLEAR:
//    - If the patient confirms they already visited the hospital -> nextStage = "CLOSING_VISITED", detectedVisitStatus = "visited", respond warmly in ${safeLanguage} thanking them and noting we will update the PHC.
//    - If the patient says they did NOT visit and also gives a reason/barrier -> nextStage = "CONFIRMING_BARRIER", detectedVisitStatus = "not_visited", classify detectedBarrier into one of [${BARRIER_CATEGORIES.join(', ')}], and ask the patient to confirm if that barrier prevented their visit in ${safeLanguage}.
//    - If the patient simply says "no" without giving a reason -> nextStage = "ASKING_BARRIER", detectedVisitStatus = "not_visited", politely ask in ${safeLanguage} what prevented them from visiting.
//    - Otherwise -> nextStage = "REPEAT_UNCLEAR", detectedVisitStatus = "unclear", ask gently to clarify in ${safeLanguage}.
// 2. If stage is ASKING_BARRIER:
//    - Classify the reason into one of [${BARRIER_CATEGORIES.join(', ')}] as detectedBarrier, set nextStage = "CONFIRMING_BARRIER", and ask the patient to confirm in ${safeLanguage}.
// 3. If stage is CONFIRMING_BARRIER:
//    - If patient says yes/correct -> nextStage = "CLOSING_COMPLETE", confirmed = true, detectedBarrier = "${pendingBarrier ? String(pendingBarrier) : 'Other'}", thank them in ${safeLanguage} and say an ASHA/healthcare worker will follow up to help.
//    - If patient says no -> nextStage = "ASKING_BARRIER", confirmed = false, ask them to explain the actual reason in ${safeLanguage}.
//    - Otherwise -> keep stage = "CONFIRMING_BARRIER", ask to confirm yes or no in ${safeLanguage}.

// Keep aiPrompt short (1-2 natural spoken sentences) in ${safeLanguage}. Set intent to a concise label (e.g. "visit_confirmed", "barrier_reported", "barrier_confirmed", "barrier_rejected", "not_visited", "unclear") and confidence to a numeric score between 0.0 and 1.0 reflecting how clear and unambiguous the patient's utterance is.
// `;

//       const configuredReasoningModel = (process.env.GEMINI_REASONING_MODEL || 'gemini-4-hydrogen').trim();
//       const reasoningModels = Array.from(
//         new Set([configuredReasoningModel, 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'])
//       );
//       const response = await withModelFallback(
//         reasoningModels,
//         (model) =>
//           ai.models.generateContent({
//             model,
//             contents: prompt,
//             config: {
//               responseMimeType: 'application/json',
//               responseSchema: {
//                 type: Type.OBJECT,
//                 properties: {
//                   nextStage: { type: Type.STRING },
//                   intent: { type: Type.STRING },
//                   confidence: { type: Type.NUMBER },
//                   aiPrompt: { type: Type.STRING },
//                   detectedVisitStatus: { type: Type.STRING },
//                   detectedBarrier: { type: Type.STRING },
//                   confirmed: { type: Type.BOOLEAN },
//                 },
//                 required: ['nextStage', 'intent', 'confidence', 'aiPrompt'],
//               },
//             },
//           })
//       );

//       const parsed = JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
//       const rawConf = typeof parsed.confidence === 'number' ? parsed.confidence : 0.85;
//       const confidence = Math.max(0, Math.min(1, rawConf));
//       res.json({ ...parsed, confidence, provider: 'Gemini AI' });
//     } catch (err) {
//       const { status, message, code } = extractErrorDetails(err);
//       res.status(status).json({ error: message, code });
//     }
//   });

//   if (process.env.NODE_ENV !== 'production') {
//     const { createServer: createViteServer } = await import('vite');
//     const vite = await createViteServer({
//       server: { middlewareMode: true },
//       appType: 'spa',
//     });
//     app.use(vite.middlewares);
//   } else {
//     const distDir = path.resolve(__dirname, 'dist');
//     if (fs.existsSync(distDir)) {
//       app.use(express.static(distDir));
//       app.get('*', (_req: Request, res: Response) => {
//         res.sendFile(path.join(distDir, 'index.html'));
//       });
//     }
//   }

//   app.listen(PORT, '0.0.0.0', () => {
//     console.log(`ThodarCare server listening on http://localhost:${PORT} (bound to 0.0.0.0:${PORT})`);
//   });
// }

// startServer().catch((err) => {
//   console.error('Failed to start ThodarCare server:', err);
//   process.exit(1);
// });




import { createServer as createHttpsServer } from 'node:https';
import { createServer as createHttpServer } from 'node:http';
import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_LANGUAGES = new Set(['Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam']);
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
  'audio/flac',
]);

const BARRIER_CATEGORIES = [
  'Transportation Difficulty',
  'Financial Constraints',
  'Appointment Unavailability',
  'Lack of Awareness',
  'Health-related Difficulty',
  'Other',
];

const SARVAM_LANG_CODES: Record<string, string> = {
  English: 'en-IN',
  Tamil: 'ta-IN',
  Hindi: 'hi-IN',
  Telugu: 'te-IN',
  Malayalam: 'ml-IN',
};

function isConfiguredSecret(val: string | undefined, placeholders: string[] = []): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !placeholders.includes(trimmed);
}

function getConfiguredProviders() {
  const geminiConfigured = isConfiguredSecret(process.env.GEMINI_API_KEY, ['MY_GEMINI_API_KEY']);
  const sarvamConfigured = isConfiguredSecret(process.env.SARVAM_API_KEY, ['MY_SARVAM_API_KEY']);
  return {
    geminiConfigured,
    sarvamConfigured,
    liveAvailable: geminiConfigured || sarvamConfigured,
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isConfiguredSecret(apiKey, ['MY_GEMINI_API_KEY'])) {
    throw Object.assign(
      new Error('Live AI credentials (GEMINI_API_KEY) are not configured. Switch to Demo Mode or configure credentials.'),
      { statusCode: 503, errorCode: 'NO_CREDENTIALS' }
    );
  }
  return new GoogleGenAI({
    apiKey: apiKey!.trim(),
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeAudioMimeType(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const base = raw.split(';')[0].trim().toLowerCase();
  if (base === 'audio/x-wav') return 'audio/wav';
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  return ALLOWED_AUDIO_MIME_TYPES.has(base) ? base : null;
}

function extractErrorDetails(err: unknown): { status: number; message: string; code: string } {
  if (err && typeof err === 'object') {
    const anyErr = err as { statusCode?: number; status?: number; message?: string; errorCode?: string };
    const status = anyErr.statusCode || anyErr.status || 500;
    let message = anyErr.message || 'Voice service request failed.';
    try {
      const parsed = JSON.parse(message) as { error?: { message?: string; code?: number } };
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
    } catch {
      // Keep the original error message.
    }
    const safeStatus = status >= 400 && status < 600 ? status : 500;
    const code =
      anyErr.errorCode ||
      (safeStatus === 429 || /quota|resource_exhausted/i.test(message)
        ? 'QUOTA_EXCEEDED'
        : safeStatus === 503 && /not configured|credentials/i.test(message)
        ? 'NO_CREDENTIALS'
        : 'UPSTREAM_ERROR');
    return { status: safeStatus, message, code };
  }
  return { status: 500, message: 'Voice service request failed.', code: 'UPSTREAM_ERROR' };
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withModelFallback<T>(
  models: string[],
  fn: (model: string) => Promise<T>
): Promise<T> {
  let lastError: unknown;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await fn(model);
      } catch (err) {
        lastError = err;
        const { status } = extractErrorDetails(err);
        if (status === 404 || status === 400) {
          break;
        }
        if ((status === 503 || status === 429) && attempt === 0) {
          await sleep(450);
          continue;
        }
        break;
      }
    }
  }
  throw lastError;
}

async function transcribeWithSarvam(
  audioBase64: string,
  mimeType: string,
  language: string
): Promise<string> {
  const sarvamKey = process.env.SARVAM_API_KEY?.trim();
  if (!isConfiguredSecret(sarvamKey, ['MY_SARVAM_API_KEY'])) {
    throw Object.assign(new Error('SARVAM_API_KEY not configured'), { statusCode: 503, errorCode: 'NO_CREDENTIALS' });
  }

  const audioBytes = Buffer.from(audioBase64, 'base64');
  const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
  const sttModel = (process.env.SARVAM_STT_MODEL || 'saaras:v2.5').trim();
  const formData = new FormData();
  formData.append('file', new Blob([audioBytes], { type: mimeType }), `recording.${ext}`);
  formData.append('model', sttModel);
  formData.append('language_code', SARVAM_LANG_CODES[language] || 'en-IN');

  const response = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: {
      'api-subscription-key': sarvamKey!,
    },
    body: formData,
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'Sarvam STT request failed.');
    throw Object.assign(new Error(errText || 'Sarvam STT failed'), { statusCode: response.status });
  }

  const data = (await response.json()) as { transcript?: string };
  return (data.transcript || '').trim();
}

async function ttsWithSarvam(text: string, language: string): Promise<string> {
  const sarvamKey = process.env.SARVAM_API_KEY?.trim();
  if (!isConfiguredSecret(sarvamKey, ['MY_SARVAM_API_KEY'])) {
    throw Object.assign(new Error('SARVAM_API_KEY not configured'), { statusCode: 503, errorCode: 'NO_CREDENTIALS' });
  }

  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': sarvamKey!,
    },
    body: JSON.stringify({
      inputs: [text.slice(0, 500)],
      target_language_code: SARVAM_LANG_CODES[language] || 'en-IN',
      speaker: 'anushka',
      model: (process.env.SARVAM_TTS_MODEL || 'bulbul:v2').trim(),
      enable_preprocessing: true,
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'Sarvam TTS request failed.');
    throw Object.assign(new Error(errText || 'Sarvam TTS failed'), { statusCode: response.status });
  }

  const data = (await response.json()) as { audios?: string[] };
  const audioBase64 = data.audios?.[0];
  if (!audioBase64) {
    throw Object.assign(new Error('Sarvam Bulbul returned empty audio.'), { statusCode: 502 });
  }
  return audioBase64;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/voice/status', (_req: Request, res: Response) => {
    res.json({
      ...getConfiguredProviders(),
      models: {
        geminiStt: (process.env.GEMINI_STT_MODEL || 'gemini-3.5-transcribe').trim(),
        geminiReasoning: (process.env.GEMINI_REASONING_MODEL || 'gemini-4-hydrogen').trim(),
        geminiTts: (process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts').trim(),
        sarvamStt: (process.env.SARVAM_STT_MODEL || 'saaras:v2.5').trim(),
        sarvamTts: (process.env.SARVAM_TTS_MODEL || 'bulbul:v2').trim(),
      },
    });
  });

  app.post('/api/voice/transcribe', async (req: Request, res: Response) => {
    try {
      const { audioBase64, mimeType, language } = req.body ?? {};
      if (typeof audioBase64 !== 'string' || audioBase64.length < 16) {
        res.status(400).json({ error: 'Recorded audio payload is missing or empty.', code: 'BAD_REQUEST' });
        return;
      }
      const normalizedMime = normalizeAudioMimeType(mimeType);
      if (!normalizedMime) {
        res.status(400).json({ error: 'Unsupported audio MIME type.', code: 'BAD_REQUEST' });
        return;
      }
      const safeLanguage =
        typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'English';

      const providers = getConfiguredProviders();
      if (!providers.liveAvailable) {
        res.status(503).json({
          error: 'No Live AI speech credentials (SARVAM_API_KEY or GEMINI_API_KEY) are configured. Switch to Demo Mode or configure credentials.',
          code: 'NO_CREDENTIALS',
        });
        return;
      }

      if (providers.sarvamConfigured) {
        try {
          const transcript = await transcribeWithSarvam(audioBase64, normalizedMime, safeLanguage);
          res.json({ transcript, provider: 'Sarvam Saaras' });
          return;
        } catch (sarvamErr) {
          if (!providers.geminiConfigured) {
            throw sarvamErr;
          }
        }
      }

      const ai = getGeminiClient();
      const configuredSttModel = (process.env.GEMINI_STT_MODEL || 'gemini-3.5-transcribe').trim();
      const sttModels = Array.from(
        new Set([configuredSttModel, 'gemini-3.5-transcribe', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'])
      );
      const response = await withModelFallback(
        sttModels,
        (model) =>
          ai.models.generateContent({
            model,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: audioBase64,
                  },
                },
                {
                  text: `Transcribe the spoken speech in this audio clip accurately. The speaker is likely speaking in ${safeLanguage} or mixing English and ${safeLanguage}. Return ONLY the exact spoken words as plain text with no extra commentary. If the audio is silent or contains no recognizable speech, return an empty string.`,
                },
              ],
            },
          })
      );

      const transcript = (response.text || '').trim();
      res.json({ transcript, provider: 'Gemini STT' });
    } catch (err) {
      const { status, message, code } = extractErrorDetails(err);
      res.status(status).json({ error: message, code });
    }
  });

  const ttsCache = new Map<string, { audioBase64: string; mimeType: string; provider: string }>();
  const setTtsCache = (key: string, val: { audioBase64: string; mimeType: string; provider: string }) => {
    if (ttsCache.size >= 100) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(key, val);
  };

  app.post('/api/voice/tts', async (req: Request, res: Response) => {
    try {
      const { text, language } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim() || text.length > 2000) {
        res.status(400).json({ error: 'Text must be a non-empty string under 2000 characters.', code: 'BAD_REQUEST' });
        return;
      }
      const safeLanguage =
        typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'English';
      const normalizedText = text.trim();
      const cacheKey = `${safeLanguage}::${normalizedText}`;

      const providers = getConfiguredProviders();
      if (!providers.liveAvailable) {
        res.status(503).json({
          error: 'No Live AI TTS credentials (SARVAM_API_KEY or GEMINI_API_KEY) are configured.',
          code: 'NO_CREDENTIALS',
        });
        return;
      }

      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      if (providers.sarvamConfigured) {
        try {
          const audioBase64 = await ttsWithSarvam(normalizedText, safeLanguage);
          const payload = { audioBase64, mimeType: 'audio/wav', provider: 'Sarvam Bulbul' };
          setTtsCache(cacheKey, payload);
          res.json(payload);
          return;
        } catch (sarvamErr) {
          if (!providers.geminiConfigured) {
            throw sarvamErr;
          }
        }
      }

      const ai = getGeminiClient();
      const configuredTtsModel = (process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts').trim();
      const ttsModels = Array.from(new Set([configuredTtsModel, 'gemini-3.8-flash-lite-tts']));
      const response = await withModelFallback(
        ttsModels,
        (model) =>
          ai.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: normalizedText,
                    speechMetadata: {
                      style: 'Warm, calm, empathetic healthcare coordinator speaking clearly',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          })
      );

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'TTS model did not return audio data.', code: 'UPSTREAM_ERROR' });
        return;
      }

      const payload = { audioBase64: base64Audio, mimeType: 'audio/wav', provider: 'Gemini TTS' };
      setTtsCache(cacheKey, payload);
      res.json(payload);
    } catch (err) {
      const { status, message, code } = extractErrorDetails(err);
      res.status(status).json({ error: message, code });
    }
  });

  app.post('/api/voice/reason', async (req: Request, res: Response) => {
    try {
      const {
        stage,
        patientInput,
        language,
        patientName,
        phc,
        hospital,
        specialty,
        pendingBarrier,
      } = req.body ?? {};

      if (typeof patientInput !== 'string' || !patientInput.trim() || patientInput.length > 1000) {
        res.status(400).json({ error: 'Patient input is required.', code: 'BAD_REQUEST' });
        return;
      }

      const safeLanguage =
        typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'English';
      const safeStage = typeof stage === 'string' ? stage : 'GREETING_VISIT_CHECK';

      const ai = getGeminiClient();
      const prompt = `
You are ThodarCare, an empathetic healthcare referral follow-up voice assistant calling a patient on behalf of their Primary Health Centre.
Context:
- Patient Name: ${String(patientName || 'Patient')}
- Referring PHC: ${String(phc || 'Primary Health Centre')}
- Destination Hospital: ${String(hospital || 'District Hospital')}
- Specialty: ${String(specialty || 'Specialist')}
- Current Conversation Stage: ${safeStage}
- Pending Barrier Being Confirmed: ${pendingBarrier ? String(pendingBarrier) : 'None'}
- Preferred Language for AI Reply: ${safeLanguage}
- Patient Said: "${patientInput.trim()}"

State Machine Rules:
1. If stage is GREETING_VISIT_CHECK or REPEAT_UNCLEAR:
   - If the patient confirms they already visited the hospital -> nextStage = "CLOSING_VISITED", detectedVisitStatus = "visited", respond warmly in ${safeLanguage} thanking them and noting we will update the PHC.
   - If the patient says they did NOT visit and also gives a reason/barrier -> nextStage = "CONFIRMING_BARRIER", detectedVisitStatus = "not_visited", classify detectedBarrier into one of [${BARRIER_CATEGORIES.join(', ')}], and ask the patient to confirm if that barrier prevented their visit in ${safeLanguage}.
   - If the patient simply says "no" without giving a reason -> nextStage = "ASKING_BARRIER", detectedVisitStatus = "not_visited", politely ask in ${safeLanguage} what prevented them from visiting.
   - Otherwise -> nextStage = "REPEAT_UNCLEAR", detectedVisitStatus = "unclear", ask gently to clarify in ${safeLanguage}.
2. If stage is ASKING_BARRIER:
   - Classify the reason into one of [${BARRIER_CATEGORIES.join(', ')}] as detectedBarrier, set nextStage = "CONFIRMING_BARRIER", and ask the patient to confirm in ${safeLanguage}.
3. If stage is CONFIRMING_BARRIER:
   - If patient says yes/correct -> nextStage = "CLOSING_COMPLETE", confirmed = true, detectedBarrier = "${pendingBarrier ? String(pendingBarrier) : 'Other'}", thank them in ${safeLanguage} and say an ASHA/healthcare worker will follow up to help.
   - If patient says no -> nextStage = "ASKING_BARRIER", confirmed = false, ask them to explain the actual reason in ${safeLanguage}.
   - Otherwise -> keep stage = "CONFIRMING_BARRIER", ask to confirm yes or no in ${safeLanguage}.

Keep aiPrompt short (1-2 natural spoken sentences) in ${safeLanguage}. Set intent to a concise label (e.g. "visit_confirmed", "barrier_reported", "barrier_confirmed", "barrier_rejected", "not_visited", "unclear") and confidence to a numeric score between 0.0 and 1.0 reflecting how clear and unambiguous the patient's utterance is.
`;

      const configuredReasoningModel = (process.env.GEMINI_REASONING_MODEL || 'gemini-4-hydrogen').trim();
      const reasoningModels = Array.from(
        new Set([configuredReasoningModel, 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'])
      );
      const response = await withModelFallback(
        reasoningModels,
        (model) =>
          ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  nextStage: { type: Type.STRING },
                  intent: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  aiPrompt: { type: Type.STRING },
                  detectedVisitStatus: { type: Type.STRING },
                  detectedBarrier: { type: Type.STRING },
                  confirmed: { type: Type.BOOLEAN },
                },
                required: ['nextStage', 'intent', 'confidence', 'aiPrompt'],
              },
            },
          })
      );

      const parsed = JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
      const rawConf = typeof parsed.confidence === 'number' ? parsed.confidence : 0.85;
      const confidence = Math.max(0, Math.min(1, rawConf));
      res.json({ ...parsed, confidence, provider: 'Gemini AI' });
    } catch (err) {
      const { status, message, code } = extractErrorDetails(err);
      res.status(status).json({ error: message, code });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Start HTTPS when both certificate files are available.
  // Otherwise, fall back to HTTP so a clean Docker deployment works.
  const sslKeyFile = process.env.SSL_KEYFILE || '/certs/thodarcare-key.pem';
  const sslCertFile = process.env.SSL_CERTFILE || '/certs/thodarcare-cert.pem';

  if (fs.existsSync(sslKeyFile) && fs.existsSync(sslCertFile)) {
    try {
      const sslOptions = {
        key: fs.readFileSync(sslKeyFile),
        cert: fs.readFileSync(sslCertFile),
      };

      createHttpsServer(sslOptions, app).listen(PORT, '0.0.0.0', () => {
        console.log(`ThodarCare HTTPS server running on port ${PORT}`);
      });
    } catch (err) {
      console.error('Unable to load SSL certificates:', err);
      process.exit(1);
    }
  } else {
    createHttpServer(app).listen(PORT, '0.0.0.0', () => {
      console.log(`ThodarCare HTTP server running on port ${PORT}`);
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start ThodarCare server:', err);
  process.exit(1);
});
