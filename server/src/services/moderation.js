const config = require("../config/env");

// Fast deterministic safety patterns (always active, even without LLM key)
const BLOCK_PATTERNS = [
  { regex: /\b(fuck|fucking|fucker|shit|bitch|bastard|asshole|dickhead|motherfucker)\b/i, reason: "Profanity is not allowed in fan chat." },
  { regex: /\b(idiot|moron|stupid\s+loser|kill\s+yourself|kys|die\s+you)\b/i, reason: "Abusive or harassing language detected." },
  { regex: /\b(madarchod|behenchod|bhosdike|chutiya|mc|bc|gandu|harami)\b/i, reason: "Abusive language is not allowed in fan chat." },
  { regex: /\b(i\s+will\s+kill|bomb\s+threat|shoot\s+you|hate\s+all)\b/i, reason: "Threats or hate speech are not allowed." },
  { regex: /(https?:\/\/\S+\.(ru|zip|xyz|top|click)\b|free\s+crypto|double\s+your\s+money)/i, reason: "Spam or suspicious link detected." },
];

function checkRuleBasedModeration(text) {
  for (const rule of BLOCK_PATTERNS) {
    if (rule.regex.test(text)) {
      return { blocked: true, reason: rule.reason, source: "rules" };
    }
  }
  return { blocked: false, reason: null, source: "rules" };
}

async function checkLlmModeration(text, apiKey = config.llmApiKey) {
  if (!apiKey || apiKey.startsWith("your_")) {
    return null;
  }

  const prompt = [
    "You are a strict cricket fan-chat moderator.",
    "Reply with ONLY valid JSON: {\"blocked\": true/false, \"reason\": \"short reason if blocked else empty\"}.",
    "Block hate speech, slurs, harassment, threats, explicit abuse, or scams.",
    "Allow normal cricket banter like 'What a shot!', 'Bad bowling!', 'Unlucky wicket!'.",
    `Message: ${JSON.stringify(text)}`,
  ].join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    // Support Groq keys (gsk_*) and Gemini keys (default)
    if (apiKey.startsWith("gsk_")) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          temperature: 0,
          max_tokens: 60,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        console.warn(`[Moderation] Groq returned HTTP ${res.status}`);
        return { unavailable: true };
      }
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content || "";
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) return { unavailable: true };
      const parsed = JSON.parse(match[0]);
      return {
        blocked: Boolean(parsed.blocked),
        reason: parsed.reason || "Message flagged by AI moderator.",
        source: "groq",
      };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 60 },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn(`[Moderation] Gemini returned HTTP ${res.status}`);
      return { unavailable: true };
    }
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return { unavailable: true };
    const parsed = JSON.parse(match[0]);
    return {
      blocked: Boolean(parsed.blocked),
      reason: parsed.reason || "Message flagged by AI moderator.",
      source: "gemini",
    };
  } catch (err) {
    console.warn(`[Moderation] LLM request failed (${err.name || "request error"})`);
    return { unavailable: true };
  } finally {
    clearTimeout(timeout);
  }
}

async function moderateMessage(text, apiKey = config.llmApiKey) {
  const ruleCheck = checkRuleBasedModeration(text);
  if (ruleCheck.blocked) {
    return ruleCheck;
  }

  const llmCheck = await checkLlmModeration(text, apiKey);
  if (llmCheck?.unavailable) {
    return {
      unavailable: true,
      reason: "Chat moderation is temporarily unavailable. Please try again shortly.",
      source: "moderation-unavailable",
    };
  }
  if (llmCheck && llmCheck.blocked) {
    return llmCheck;
  }

  return { blocked: false, reason: null, source: llmCheck ? llmCheck.source : "rules" };
}

module.exports = {
  checkRuleBasedModeration,
  moderateMessage,
};
