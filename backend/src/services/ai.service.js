import { env } from '../config/env.js';

function isKeyConfigured() {
  return Boolean(
    env.AI_API_KEY &&
      env.AI_API_KEY.trim().length > 8 &&
      env.AI_API_KEY !== 'your_ai_api_key' &&
      env.AI_API_KEY !== 'gsk_your_groq_api_key_here'
  );
}

export function getAIStatus() {
  const configured = isKeyConfigured();
  return {
    configured,
    provider: env.AI_PROVIDER,
    model: configured ? env.AI_MODEL : 'EduCare-AI-Local',
    mode: configured ? 'live' : 'fallback'
  };
}

async function callGeminiAPI(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.AI_MODEL}:generateContent?key=${env.AI_API_KEY}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 700 }
    })
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    console.error(`[EduCare AI] Gemini error ${response.status}:`, errText.slice(0, 300));
    return null;
  }
  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

async function callOpenAICompatibleAPI(prompt) {
  const baseUrl = (env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.AI_API_KEY}`
    },
    body: JSON.stringify({
      model: env.AI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are EduCare AI, a clear, encouraging educational tutor assistant. Never claim to be a verified human tutor. Explicitly note any uncertainty.'
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.4,
      max_tokens: 700
    })
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    console.error(`[EduCare AI] OpenAI-compatible error ${response.status}:`, errText.slice(0, 300));
    return null;
  }
  const data = await response.json();
  return data?.choices?.[0]?.message?.content || null;
}

async function callExternalAI(prompt) {
  if (!isKeyConfigured()) return null;
  try {
    if (env.AI_PROVIDER === 'openai') {
      return await callOpenAICompatibleAPI(prompt);
    }
    return await callGeminiAPI(prompt);
  } catch (err) {
    console.error('[EduCare AI] External API call failed:', err.message);
    return null;
  }
}

export async function generateEducationalAnswer({
  standardName = 'School Level',
  subjectName = 'General',
  chapterTitle = '',
  lectureTitle = '',
  question,
  history = []
}) {
  const historyText = history.length
    ? `\nPrevious conversation:\n${history.map((h) => `${h.role}: ${h.content}`).join('\n')}`
    : '';

  const prompt = [
    'You are EduCare AI, a helpful educational study companion.',
    'Explain clearly step-by-step using simple language suitable for the student standard.',
    'Never present your answer as a verified human tutor response.',
    'If the question is ambiguous or outside the provided context, explicitly state your uncertainty.',
    `Context: ${standardName} | Subject: ${subjectName}${chapterTitle ? ` | Chapter: ${chapterTitle}` : ''}${lectureTitle ? ` | Lecture: ${lectureTitle}` : ''}`,
    historyText,
    `Student Question: ${question}`
  ].join('\n');

  const externalText = await callExternalAI(prompt);
  if (externalText) {
    const uncertain = /not sure|uncertain|ambiguous|clarify/i.test(externalText);
    return {
      text: externalText,
      model: env.AI_MODEL,
      uncertain
    };
  }

  const isVague = question.trim().length < 12;
  const fallbackText = isVague
    ? `I'm not completely sure what specific part of "${chapterTitle || subjectName}" you're asking about because the question is very brief. Could you share a bit more detail or the exact step you're stuck on? You can also click "Ask Course Captain" for verified guidance.`
    : `EduCare AI Study Assistant (${subjectName}${chapterTitle ? ` — ${chapterTitle}` : ''}):\n\nTo approach "${question}":\n1. Identify the core concept or formula from ${chapterTitle || subjectName}.\n2. List the given information and what you need to solve for.\n3. Work through the steps carefully and verify units, signs, and edge cases.\n\nNote: Running in local study mode because AI_API_KEY is not configured in backend/.env. Add a Gemini or OpenAI API key to enable live AI answers. This is an AI-generated response, not a verified tutor answer.`;

  return {
    text: fallbackText,
    model: 'EduCare-AI-Local',
    uncertain: isVague
  };
}

export async function generateBotAnswerForQuestion(questionDoc) {
  const prompt = `Answer this ${questionDoc.questionType} question concisely with just the final answer:\n${questionDoc.questionText}\nOptions: ${(questionDoc.options || []).join(', ')}`;
  const external = await callExternalAI(prompt);

  if (external && questionDoc.options?.length) {
    const matched = questionDoc.options.find((opt) =>
      external.toLowerCase().includes(String(opt).toLowerCase())
    );
    if (matched) return matched;
  }

  // Fair simulated AI opponent (does NOT peek at correctAnswer)
  if (questionDoc.options?.length) {
    const idx = Math.floor(Math.random() * questionDoc.options.length);
    return questionDoc.options[idx];
  }
  return '0';
}
