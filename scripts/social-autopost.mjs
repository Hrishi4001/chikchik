import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const GRAPH_API_BASE = "https://graph.facebook.com/v21.0";
const DEFAULT_GEMINI_MODELS = [
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
];
const RETRYABLE_GEMINI_STATUSES = new Set([404, 429, 503]);
const IMAGE_RETRY_ATTEMPTS = 3;
const IMAGE_RETRY_DELAY_MS = 4000;
const MAX_IMAGE_PROMPT_LENGTH = 200;
const MAX_HASHTAGS = 10;
const IG_POLL_MAX_ATTEMPTS = 12;
const IG_POLL_INTERVAL_MS = 3000;

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = resolve(__dirname, "social-config.json");

function parseArgs(argv) {
  return {
    dryRun: argv.includes("--dry-run") || process.env.DRY_RUN === "true",
  };
}

function getDayOfYear(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  const diffMs = date.getTime() - start.getTime();
  return Math.floor(diffMs / 86_400_000);
}

function redactSecrets(text, secrets) {
  let output = String(text);
  for (const secret of secrets) {
    if (secret) {
      output = output.split(secret).join("[REDACTED]");
    }
  }
  return output;
}

function sanitizeSecret(value) {
  if (!value) return "";
  return String(value)
    .replace(/[\u0000-\u0020\u007f-\u009f\u00a0\u200b-\u200d\ufeff]+/g, "")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "");
}

function assertValidHeaderSecret(name, value) {
  if (!value) return;
  const badMatch = value.match(/[^\x21-\x7e]/);
  if (badMatch) {
    const code = badMatch[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
    throw new Error(
      `${name} contains an invalid character (U+${code}, length ${value.length}). Please re-copy the secret value cleanly without extra characters.`,
    );
  }
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function loadConfig() {
  const raw = readFileSync(CONFIG_PATH, "utf8");
  const config = JSON.parse(raw);

  if (!Array.isArray(config.topics) || config.topics.length === 0) {
    throw new Error("scripts/social-config.json must include at least one entry in 'topics'.");
  }

  return config;
}

function pickTopic(config, dayOfYear) {
  const override = process.env.TOPIC_OVERRIDE?.trim();
  if (override) {
    return override;
  }
  return config.topics[dayOfYear % config.topics.length];
}

function normalizeHashtag(tag) {
  const cleaned = String(tag).trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  return cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
}

function buildFullCaption(generated, config) {
  const parts = [generated.caption.trim()];

  const ctaParts = [config.callToAction?.trim(), config.websiteUrl?.trim()].filter(Boolean);
  if (ctaParts.length > 0) {
    parts.push(ctaParts.join(" "));
  }

  const seen = new Set();
  const hashtags = [];
  const rawTags = [
    ...(Array.isArray(generated.hashtags) ? generated.hashtags : []),
    ...(Array.isArray(config.defaultHashtags) ? config.defaultHashtags : []),
  ];

  for (const rawTag of rawTags) {
    const tag = normalizeHashtag(rawTag);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      hashtags.push(tag);
    }
    if (hashtags.length >= MAX_HASHTAGS) break;
  }

  if (hashtags.length > 0) {
    parts.push(hashtags.join(" "));
  }

  return parts.join("\n\n");
}

async function requestGeminiModel(model, prompt, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.8,
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    const error = new Error(`Gemini API request failed (${response.status}) on ${model}: ${body}`);
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error(`Gemini API returned an empty response on ${model}.`);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`Gemini API returned non-JSON text on ${model}: ${rawText}`);
  }

  if (!parsed?.caption || !parsed?.imagePrompt) {
    throw new Error(
      `Gemini API JSON response on ${model} is missing required 'caption' or 'imagePrompt' fields.`,
    );
  }

  return parsed;
}

async function generatePostWithGemini(config, topic, apiKey) {
  const customModel = process.env.GEMINI_MODEL?.trim();
  const models = customModel ? [customModel] : DEFAULT_GEMINI_MODELS;

  const prompt = [
    `You are the social media manager for "${config.brandName || "our brand"}".`,
    `Brand description: ${config.brandDescription || "A modern consumer brand."}`,
    `Tone: ${config.tone || "friendly, engaging, concise"}`,
    `Today's topic: ${topic}`,
    `Visual style guidance: ${config.imageStyle || "clean modern photography, square 1:1 composition, no text overlay"}`,
    "",
    "Write one high-engagement post optimized for reach, likes, saves, and comments on both Facebook and Instagram.",
    "Return valid JSON with exactly these fields:",
    '- "caption": string (Line 1: scroll-stopping hook under 10 words with 1-2 fitting emojis max; Middle: 1-2 short, mobile-readable lines separated by a blank line highlighting the vibe/craft; Closing line: a specific, fun question that prompts readers to comment their pick or tag a friend. No hashtags inside the caption, no markdown formatting)',
    '- "hashtags": array of 5-7 relevant hashtag strings starting with "#"',
    '- "imagePrompt": string (concise English prompt under 180 characters for a square 1:1 photo/illustration matching the topic and visual style, with no embedded text)',
  ].join("\n");

  let lastError;
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    try {
      return await requestGeminiModel(model, prompt, apiKey);
    } catch (err) {
      lastError = err;
      const canRetryNext =
        i < models.length - 1 &&
        typeof err?.status === "number" &&
        RETRYABLE_GEMINI_STATUSES.has(err.status);
      if (!canRetryNext) {
        throw err;
      }
      console.warn(`Gemini model "${model}" returned ${err.status}; trying fallback "${models[i + 1]}".`);
    }
  }

  throw lastError;
}

async function uploadToCloudinary(sourceUrl, cloudName, uploadPreset) {
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  const form = new URLSearchParams({
    file: sourceUrl,
    upload_preset: uploadPreset,
  });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Cloudinary upload failed (${response.status}): ${body}`);
  }

  const result = await response.json();
  if (!result?.secure_url) {
    throw new Error("Cloudinary upload did not return 'secure_url'.");
  }
  return result.secure_url;
}

async function warmAndVerifyImageUrl(url) {
  let lastError;
  for (let attempt = 1; attempt <= IMAGE_RETRY_ATTEMPTS; attempt += 1) {
    const response = await fetch(url, { method: "GET" });
    if (response.ok) {
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) {
        throw new Error(`Generated image URL returned unexpected content-type "${contentType}".`);
      }
      return;
    }

    lastError = new Error(`Generated image URL check failed (${response.status}) for ${url}`);
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === IMAGE_RETRY_ATTEMPTS) {
      throw lastError;
    }
    console.warn(`Image URL returned ${response.status}; retrying (${attempt}/${IMAGE_RETRY_ATTEMPTS})...`);
    await sleep(IMAGE_RETRY_DELAY_MS);
  }
  throw lastError;
}

async function resolveImageUrl(config, imagePrompt, dayOfYear) {
  const override = process.env.IMAGE_URL_OVERRIDE?.trim();
  if (override) {
    return override;
  }

  if (Array.isArray(config.imageUrls) && config.imageUrls.length > 0) {
    const validUrls = config.imageUrls.map((u) => String(u).trim()).filter(Boolean);
    if (validUrls.length > 0) {
      return validUrls[dayOfYear % validUrls.length];
    }
  }

  const concisePrompt = String(imagePrompt).trim().slice(0, MAX_IMAGE_PROMPT_LENGTH);
  const seed = dayOfYear * 1000 + new Date().getUTCFullYear();
  const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(concisePrompt)}?width=1080&height=1080&nologo=true&seed=${seed}`;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();

  if (cloudName && uploadPreset) {
    return uploadToCloudinary(pollinationsUrl, cloudName, uploadPreset);
  }

  await warmAndVerifyImageUrl(pollinationsUrl);
  return pollinationsUrl;
}

async function graphRequest(path, { method = "POST", body, query } = {}) {
  const url = new URL(`${GRAPH_API_BASE}/${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
  }

  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.error) {
    const msg = payload?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Meta Graph API error on ${path}: ${msg}`);
  }

  return payload;
}

async function publishToFacebook(pageId, accessToken, imageUrl, caption, secrets) {
  const pageInfo = await graphRequest(encodeURIComponent(pageId), {
    method: "GET",
    query: {
      fields: "access_token",
      access_token: accessToken,
    },
  });
  const pageToken = pageInfo?.access_token || accessToken;
  if (pageInfo?.access_token && Array.isArray(secrets)) {
    secrets.push(pageInfo.access_token);
  }

  const result = await graphRequest(`${encodeURIComponent(pageId)}/photos`, {
    method: "POST",
    body: {
      url: imageUrl,
      message: caption,
      access_token: pageToken,
    },
  });
  return result.post_id || result.id;
}

async function publishToInstagram(igUserId, accessToken, imageUrl, caption) {
  const container = await graphRequest(`${encodeURIComponent(igUserId)}/media`, {
    method: "POST",
    body: {
      image_url: imageUrl,
      caption,
      access_token: accessToken,
    },
  });

  const creationId = container.id;
  if (!creationId) {
    throw new Error("Instagram media container creation did not return an ID.");
  }

  for (let attempt = 1; attempt <= IG_POLL_MAX_ATTEMPTS; attempt += 1) {
    const statusPayload = await graphRequest(encodeURIComponent(creationId), {
      method: "GET",
      query: {
        fields: "status_code",
        access_token: accessToken,
      },
    });

    const status = statusPayload.status_code;
    if (status === "FINISHED") {
      break;
    }
    if (status === "ERROR" || status === "EXPIRED") {
      throw new Error(`Instagram media container failed with status "${status}".`);
    }
    if (attempt === IG_POLL_MAX_ATTEMPTS) {
      throw new Error(`Instagram media container timed out in status "${status || "UNKNOWN"}".`);
    }
    await sleep(IG_POLL_INTERVAL_MS);
  }

  const published = await graphRequest(`${encodeURIComponent(igUserId)}/media_publish`, {
    method: "POST",
    body: {
      creation_id: creationId,
      access_token: accessToken,
    },
  });

  return published.id;
}

async function main() {
  const { dryRun } = parseArgs(process.argv.slice(2));
  const rawGeminiApiKey = process.env.GEMINI_API_KEY;
  const rawMetaAccessToken = process.env.META_ACCESS_TOKEN;
  const geminiApiKey = sanitizeSecret(rawGeminiApiKey);
  const metaAccessToken = sanitizeSecret(rawMetaAccessToken);
  const fbPageId = sanitizeSecret(process.env.FB_PAGE_ID);
  const igUserId = sanitizeSecret(process.env.IG_USER_ID);
  const postToFb = Boolean(fbPageId) && process.env.POST_TO_FACEBOOK !== "false";
  const postToIg = Boolean(igUserId) && process.env.POST_TO_INSTAGRAM !== "false";

  const secrets = [rawGeminiApiKey, geminiApiKey, rawMetaAccessToken, metaAccessToken];

  try {
    if (!geminiApiKey) {
      throw new Error(
        "Missing GEMINI_API_KEY. Create a free key in Google AI Studio and set it as an environment variable or GitHub secret.",
      );
    }
    assertValidHeaderSecret("GEMINI_API_KEY", geminiApiKey);

    if (!dryRun) {
      if (!metaAccessToken) {
        throw new Error(
          "Missing META_ACCESS_TOKEN. Set META_ACCESS_TOKEN or run with --dry-run to preview without posting.",
        );
      }
      if (!postToFb && !postToIg) {
        throw new Error(
          "No publishing target enabled. Set FB_PAGE_ID and/or IG_USER_ID (and ensure POST_TO_FACEBOOK / POST_TO_INSTAGRAM are not 'false').",
        );
      }
    }

    const config = loadConfig();
    const dayOfYear = getDayOfYear();
    const topic = pickTopic(config, dayOfYear);

    console.log(`Selected topic: ${topic}`);
    const generated = await generatePostWithGemini(config, topic, geminiApiKey);
    const fullCaption = buildFullCaption(generated, config);
    const imageUrl = await resolveImageUrl(config, generated.imagePrompt, dayOfYear);

    if (dryRun) {
      console.log("\n=== DRY RUN PREVIEW (nothing published) ===");
      console.log(`Topic: ${topic}`);
      console.log(`Image URL: ${imageUrl}`);
      console.log(`Image Prompt: ${generated.imagePrompt}`);
      console.log("\nCaption:\n" + fullCaption);
      return;
    }

    const errors = [];

    if (postToFb) {
      try {
        const fbPostId = await publishToFacebook(
          fbPageId,
          metaAccessToken,
          imageUrl,
          fullCaption,
          secrets,
        );
        console.log(`Published to Facebook Page (${fbPageId}): post ID ${fbPostId}`);
      } catch (err) {
        const message = redactSecrets(err instanceof Error ? err.message : String(err), secrets);
        console.error(`Facebook publish failed: ${message}`);
        errors.push(`Facebook: ${message}`);
      }
    } else {
      console.log("Skipping Facebook (FB_PAGE_ID not set or POST_TO_FACEBOOK=false).");
    }

    if (postToIg) {
      try {
        const igMediaId = await publishToInstagram(igUserId, metaAccessToken, imageUrl, fullCaption);
        console.log(`Published to Instagram (${igUserId}): media ID ${igMediaId}`);
      } catch (err) {
        const message = redactSecrets(err instanceof Error ? err.message : String(err), secrets);
        console.error(`Instagram publish failed: ${message}`);
        errors.push(`Instagram: ${message}`);
      }
    } else {
      console.log("Skipping Instagram (IG_USER_ID not set or POST_TO_INSTAGRAM=false).");
    }

    if (errors.length > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    const message = redactSecrets(err instanceof Error ? err.message : String(err), secrets);
    console.error(`Error: ${message}`);
    process.exitCode = 1;
  }
}

main();
