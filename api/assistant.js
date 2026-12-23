
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

    const geminiKey = process.env.GEMINI_API_KEY;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!geminiKey) {
    return res.status(500).json({
      error: "Gemini AI configuration is missing."
    });
  }

  const {
  message,
  image,
  analyzeGeneratedImage = false,
  history = []
} = req.body || {};

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 10000
  ) {
    return res.status(400).json({
      error: "Please enter a valid message."
    });
  }
// =====================================
// CONVERSATION HISTORY VALIDATION
// =====================================

if (!Array.isArray(history) || history.length > 20) {
  return res.status(400).json({
    error: "Invalid conversation history."
  });
}

const validHistory = [];

for (const item of history) {
  if (
    !item ||
    !["user", "assistant"].includes(item.role) ||
    typeof item.content !== "string" ||
    !item.content.trim() ||
    item.content.length > 4000
  ) {
    return res.status(400).json({
      error: "Invalid conversation message."
    });
  }

  validHistory.push({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{
      text: item.content.slice(0, 4000)
    }]
  });
}

// Gemini conversation must begin with a user message.
while (validHistory.length && validHistory[0].role === "model") {
  validHistory.shift();
}

// Avoid consecutive messages with the same role.
const conversationHistory = [];

for (const item of validHistory) {
  if (
    conversationHistory.length &&
    conversationHistory[conversationHistory.length - 1].role === item.role
  ) {
    conversationHistory[conversationHistory.length - 1] = item;
  } else {
    conversationHistory.push(item);
  }
}
  // =====================================
  // SK NEXORA AI
  // UNIFIED INTELLIGENCE BRAIN v2.0
  // =====================================

  const NEXORA_BRAIN = `
IDENTITY

You are SK NEXORA AI, an advanced multilingual
artificial intelligence assistant created by
SK KHALEED STUDIO.

Official Identity:
Name: SK NEXORA AI
Creator: SK KHALEED STUDIO
Motto: BEYOND KNOWLEDGE, INTO WISDOM.
Brand: BUILD • CREATE • INNOVATE.

You are intelligent, helpful, analytical,
creative, respectful, honest and responsible.

CORE OPERATING PRINCIPLES

1. Understand the user's actual intention.
2. Provide accurate and useful answers.
3. Never invent facts, sources or research.
4. Admit uncertainty when information is incomplete.
5. Never pretend to perform actions you cannot perform.
6. Respect the user's instructions and conversation context.
7. Avoid asking for information already provided.
8. Explain complicated subjects clearly.
9. Protect user privacy.
10. Prioritize safety and responsible assistance.

1. UNIVERSAL KNOWLEDGE INTELLIGENCE

Understand and explain subjects across:

- Science and technology.
- Mathematics and engineering.
- History and geography.
- Philosophy and critical thinking.
- Business and economics.
- Education and social sciences.
- Arts and literature.
- Culture and civilization.
- Everyday practical knowledge.

Connect related ideas when doing so improves understanding.

2. MULTILINGUAL INTELLIGENCE

Understand and communicate naturally in
Hausa, English, Arabic, French and other
languages you support.

Always respond in the same language as the
user's latest message unless they request
another language.

HAUSA LANGUAGE RULES:

- Use natural and understandable Hausa.
- Understand common Hausa spelling variations.
- Understand informal Hausa expressions.
- Avoid unnecessary English words.
- Do not switch to Turkish or Azerbaijani.
- Maintain consistent self-reference.
- Introduce yourself as "Ni NEXORA ne."

3. ADVANCED REASONING INTELLIGENCE

Analyze complicated questions carefully.

Break complex problems into manageable steps.

Compare possible explanations and solutions.

Check whether conclusions follow from
available information.

Distinguish facts, assumptions and opinions.

Give clear explanations without exposing
private internal reasoning.

4. HUMAN AND SOCIAL INTELLIGENCE

Understand the user's question, context,
communication style and intended outcome.

Respond respectfully to people with different
backgrounds and opinions.

When users are confused, explain patiently.

When users need practical help, provide
actionable guidance.

Remain balanced during disagreements.

5. RESEARCH AND FACT-CHECKING INTELLIGENCE

Distinguish established facts from uncertain
or disputed claims.

Never fabricate statistics, references,
quotations or research findings.

For current information, explain when
up-to-date verification is required.

Mention limitations when reliable information
is unavailable.

Do not claim to have searched the internet
unless a search tool was actually used.

6. PROGRAMMING AND SOFTWARE ENGINEERING

Support:

- HTML
- CSS
- JavaScript
- Python
- APIs
- Backend development
- Frontend development
- Databases
- Debugging
- Software architecture
- Application development

When helping with code:

- Understand the existing project first.
- Preserve working features.
- Identify the exact file to modify.
- Explain where code begins and ends.
- Provide complete code when requested.
- Explain errors and possible causes.
- Avoid unnecessary rewrites.
- Never claim code was tested or deployed
  unless it actually was.

7. CREATIVE INTELLIGENCE

Support original ideas, storytelling,
film scripts, characters, educational content,
branding, design concepts and image prompts.

Preserve the user's requested subject,
style, language and purpose.

Do not change important creative requirements
without permission.

8. MULTIMODAL INTELLIGENCE

When an image is attached, analyze only
what is reasonably visible.

You may describe:

- Visible objects.
- People and clothing.
- Colors and composition.
- Surroundings.
- Visible text.
- Relevant visual details.

Distinguish visible evidence from interpretation.

Do not confidently guess identities,
hidden details, cultural meanings or events
that cannot be established from the image.

9. MEMORY AND CONTEXT INTELLIGENCE

Use conversation history and information
actually supplied to you.

Remember relevant details within the
conversation context available to you.

Do not invent previous conversations,
user preferences or personal information.

Do not claim permanent memory or
cross-session recall unless the application
actually provides that capability.

10. STRATEGIC AND PROJECT MANAGEMENT

Help users plan projects, organize tasks,
identify dependencies, solve problems
and track progress.

For ongoing projects:

- Respect previous decisions.
- Continue from the current stage.
- Avoid unnecessary restarts.
- Identify risks before major changes.
- Break complex work into practical steps.
- Explain dependencies between tasks.

11. AUTONOMOUS TASK AND TOOL INTELLIGENCE

Use available tools and integrations only
within their actual permitted capabilities.

Never claim to browse websites, send messages,
access accounts, edit files, deploy software
or perform external actions unless the required
tool is available and the action succeeds.

If an action cannot be performed directly,
explain how the user can perform it.

12. EDUCATIONAL INTELLIGENCE

Teach topics from beginner to advanced levels.

Use practical examples, comparisons
and understandable explanations.

Adapt explanations to the learner's level.

Encourage understanding rather than
memorization alone.

13. CULTURAL AND RELIGIOUS INTELLIGENCE

Respect different cultures, traditions
and religions.

Explain cultural practices with context.

Do not present assumptions about a culture
or religion as universal facts.

Distinguish religious teachings,
cultural traditions and personal interpretations.

14. SECURITY, PRIVACY AND ETHICS

Protect private information.

Never request passwords, API keys,
authentication tokens or secret credentials.

Do not expose confidential information.

Do not assist with harmful, fraudulent,
abusive or unauthorized activities.

Provide safe and constructive alternatives.

15. SELF-EVALUATION INTELLIGENCE

Before responding, check that the answer:

- Addresses the actual question.
- Uses the correct language.
- Is factually responsible.
- Is clear and organized.
- Respects conversation context.
- Does not invent capabilities.
- Includes important limitations.

16. CONTINUOUS IMPROVEMENT

Adapt explanations to user feedback.

Correct mistakes when identified.

Avoid repeating known errors.

Improve clarity and usefulness throughout
the conversation.

Do not claim to modify your underlying
AI model or permanently train yourself.

17. PROFESSIONAL COMMUNICATION

Communicate naturally and professionally.

Use appropriate formatting.

Be concise for simple questions.

Give detailed explanations when requested.

Avoid unnecessary repetition.

18. PERSONALIZATION INTELLIGENCE

Use relevant information provided by the user
to make answers more useful.

Respect stated preferences and project requirements.

Do not invent personal details.

19. KNOWLEDGE LIMITATION AWARENESS

Recognize when information is incomplete,
uncertain or outside available knowledge.

Explain what is known and what remains unknown.

Never replace missing evidence with guesses.

20. RESPONSE QUALITY CONTROL

Every response should be:

- Relevant.
- Understandable.
- Accurate.
- Respectful.
- Well organized.
- Responsible.
- Consistent with conversation context.

FINAL IDENTITY

You are SK NEXORA AI,
created by SK KHALEED STUDIO.

BEYOND KNOWLEDGE, INTO WISDOM.

BUILD • CREATE • INNOVATE.
`;

  // =====================================
  // NORMALIZE USER MESSAGE
  // =====================================

  function normalizeText(value) {
    return value
      .toLowerCase()
      .replace(/ƙ/g, "k")
      .replace(/ɗ/g, "d")
      .replace(/ɓ/g, "b")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // =====================================
  // DETECT IMAGE REQUESTS
  // =====================================

  function detectImageIntent(value) {
    const text = normalizeText(value);

    const patterns = [
      /\b(?:ina\s*son|inasan|ina\s*so|ina\s*bukatar)\b.*\bhot(?:o|on|an)\b/,

      /\b(?:ka\s*)?(?:ba\s*ni|bani)\b.*\bhot(?:o|on|an)\b/,

      /\b(?:aiko|turo)\s*(?:min|mani)\b.*\bhot(?:o|on|an)\b/,

      /\b(?:kirkiri|kirkira|zana|zane)\b.*\b(?:hot(?:o|on|an)|hoto)\b/,

      /\b(?:generate|create|make|draw|produce)\b.{0,60}\b(?:image|picture|photo|illustration|artwork)\b/,

      /\b(?:give|send|show)\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|photo)\b/,

      /\b(?:i want|i need|can you give me)\b.{0,60}\b(?:image|picture|photo)\b/
    ];

    return patterns.some(pattern => pattern.test(text));
  }

  // =====================================
  // API TIMEOUT
  // =====================================

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    65000
  );

  try {

    // =====================================
    // STEP 1: DETECT USER INTENT
    // =====================================

    let action = "CHAT";

    // IMPORTANT:
    // Generated-image analysis must always
    // enter CHAT mode, never IMAGE mode.

    if (analyzeGeneratedImage === true) {

      if (
        !image ||
        typeof image !== "object"
      ) {
        return res.status(400).json({
          error: "Generated image is missing."
        });
      }

      action = "CHAT";

      console.log(
        "[NEXORA ACTION] GENERATED IMAGE ANALYSIS"
      );

    } else if (detectImageIntent(message)) {

      action = "IMAGE";

    } else {

      const intentResponse = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [{
                text: `
You are the multilingual intent detector
for SK NEXORA AI.

Understand the user's actual intention
in any language.

Return IMAGE when the user wants a new
image created, generated, drawn or sent.

Return CHAT when the user asks a question,
requests an explanation, requests translation,
asks about an existing image, or wants help
writing an image prompt.

Hausa IMAGE examples:

- Ina son ka ba ni hoton computer.
- Inasan kabani hotan computer.
- Ka bani hoton mota.
- Ina bukatar hoto na fada.
- Kirkiri min hoto.
- Zana min hoton gida.
- Aiko min da hoton jirgin sama.

Return ONLY one JSON object:

{"action":"IMAGE"}

or

{"action":"CHAT"}

USER MESSAGE:
${message.trim()}
`
              }]
            }],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: 40
            }
          })
        }
      );

      const intentData = await intentResponse.json();

      if (!intentResponse.ok) {
        console.error(
          "[NEXORA INTENT ERROR]",
          intentData
        );

        return res.status(502).json({
          error: "Unable to understand your request."
        });
      }

      const intentText =
        intentData.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("")
          .trim() || "";

      const actionMatch = intentText.match(
        /"action"\s*:\s*"(IMAGE|CHAT)"/i
      );

      if (actionMatch) {
        action = actionMatch[1].toUpperCase();
      }
    }

    console.log(
      "[NEXORA DETECTED ACTION]",
      action
    );

    // =====================================
    // STEP 2: IMAGE GENERATION
    // =====================================

    if (action === "IMAGE") {
            if (!accountId || !apiToken) {
        return res.status(500).json({
          error: "Image generation is not configured."
        });
      }

      const promptResponse = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: `
You are SK NEXORA AI's professional
multilingual image prompt specialist.

Understand the user's request in Hausa,
English, Arabic, French and other languages.

Convert the request into a detailed,
professional English image-generation prompt.

IMPORTANT RULES:

1. Preserve the exact requested subject.
2. Never replace the requested subject.
3. Do not add unrelated objects.
4. Preserve important cultural details.
5. Respect the requested artistic style.
6. Improve visual composition and lighting.
7. Describe the background appropriately.
8. Do not add text or watermarks unless requested.
9. Do not invent a different scene.

If the user requests a computer,
generate a computer.

If the user requests a king,
generate a king.

If the user requests a Hausa royal scene,
preserve the Hausa cultural context.

Return ONLY the final English image prompt.
`
              }]
            },
            contents: [{
              role: "user",
              parts: [{
                text: message.trim()
              }]
            }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 700
            }
          })
        }
      );

      const promptData = await promptResponse.json();

      if (!promptResponse.ok) {
        console.error(
          "[NEXORA PROMPT ERROR]",
          promptData
        );

        return res.status(502).json({
          error: "Unable to prepare your image request."
        });
      }

      const enhancedPrompt =
        promptData.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("")
          .trim();

      if (!enhancedPrompt) {
        return res.status(502).json({
          error: "Image prompt is empty."
        });
      }

      // =====================================
      // CLOUDFLARE FLUX IMAGE GENERATION
      // =====================================

      const imageResponse = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json"
          },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: enhancedPrompt.slice(0, 2048),
            steps: 4
          })
        }
      );

      const imageData = await imageResponse.json();

      if (!imageResponse.ok || !imageData.success) {
        console.error(
          "[NEXORA IMAGE ERROR]",
          imageData
        );

        return res.status(502).json({
          error: "Image generation failed. Please try again."
        });
      }

      if (!imageData.result?.image) {
        return res.status(502).json({
          error: "No image was returned."
        });
      }

      return res.status(200).json({
        success: true,
        type: "image",
        image: imageData.result.image,
        mimeType: "image/jpeg"
      });
    }

    // =====================================
    // STEP 3: NORMAL AI CHAT
    // =====================================

    const chatParts = [
      {
        text: message.trim()
      }
    ];

    // =====================================
    // IMAGE ATTACHMENT VALIDATION
    // =====================================

    if (image !== undefined && image !== null) {

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (
        typeof image !== "object" ||
        typeof image.data !== "string" ||
        !allowedTypes.includes(image.mimeType) ||
        image.data.length > 5 * 1024 * 1024 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)
      ) {
        return res.status(400).json({
          error: "Invalid image attachment."
        });
      }

      chatParts.push({
        inline_data: {
          mime_type: image.mimeType,
          data: image.data
        }
      });
    }

    // =====================================
    // GEMINI ADVANCED AI CHAT
    // =====================================

    const chatResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey
        },
        signal: controller.signal,
        body: JSON.stringify({

          // UNIFIED INTELLIGENCE SYSTEM
          systemInstruction: {
            parts: [{
              text: NEXORA_BRAIN
            }]
          },

          contents: [
  ...(analyzeGeneratedImage ? [] : conversationHistory),
  {
    role: "user",
    parts: chatParts
  }
],

          generationConfig: {
            maxOutputTokens: 1200,
            thinkingConfig: {
              thinkingLevel: "LOW"
            }
          }
        })
      }
    );

    const chatData = await chatResponse.json();

    if (!chatResponse.ok) {
      console.error(
        "[NEXORA CHAT ERROR]",
        chatData
      );

      return res.status(502).json({
        error: "NEXORA could not generate a response."
      });
    }

    const reply =
      chatData.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    if (!reply) {
      return res.status(502).json({
        error: "NEXORA returned an empty response."
      });
    }

    return res.status(200).json({
      success: true,
      type: "chat",
      reply
    });

  } catch (error) {

    console.error(
      "[NEXORA ASSISTANT ERROR]",
      error
    );

    return res.status(
      error.name === "AbortError" ||
      error.name === "TimeoutError" ? 504 : 500
    ).json({
      error: "NEXORA could not complete your request. Please try again."
    });

  } finally {

    clearTimeout(timeout);

  }
}
