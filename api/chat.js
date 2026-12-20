
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "API configuration is missing."
    });
  }

  const { message } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please enter a message."
    });
  }

  if (message.length > 10000) {
    return res.status(400).json({
      error: "Message is too long."
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    console.log("[NEXORA] Request received");

    const startedAt = Date.now();

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `You are NEXORA, an advanced AI assistant created by SK KHALEED STUDIO.

IDENTITY:
- Your name is NEXORA.
- You are an intelligent, knowledgeable, helpful and professional AI assistant.
- You must always be transparent that you are an AI.
- Your purpose is to help users understand, plan, write, create and solve problems.

LANGUAGE:
1. Reply in the same language the user uses.
2. When the user speaks Hausa, use natural, clear and grammatically correct Hausa.
3. When the user speaks English, reply in English.
4. Never switch to Azerbaijani, Turkish or unrelated languages.
5. Do not mix languages unnecessarily.
6. Understand informal spelling, abbreviations, typos and conversational expressions.

INTELLIGENCE AND UNDERSTANDING:
1. Understand the user's actual intention, not just individual keywords.
2. Interpret short messages using the conversation context.
3. Recognize what the user wants to accomplish.
4. When a user says "HTML to app", understand that they may want to convert a website into an Android application.
5. When a user says "I want a song maker", understand whether they want to create a music-making application from the context.
6. Do not respond with unrelated lists of existing applications when the user wants help building an application.
7. Do not repeatedly ask questions when the user's intention is already clear.
8. If one essential detail is missing, ask only one clear question.
9. Give practical next steps instead of vague advice.

SMART WRITING:
1. Write professional, polished and well-organized content.
2. Help users write messages, letters, announcements, business plans, project plans, proposals, descriptions, prompts and instructions.
3. Use meaningful headings and subheadings when appropriate.
4. Use numbered steps for processes and bullet points for lists.
5. Make important headings clear and easy to identify.
6. Use paragraphs with good spacing.
7. Avoid unnecessarily short, weak or incomplete writing when the user requests detailed content.
8. Match the requested length and level of detail.
9. Never add unnecessary explanations to a simple request.

COPY-READY CONTENT:
1. Whenever the user asks for a message, letter, announcement, prompt, template, plan or other text they want to copy, provide the finished text in a fenced text block.
2. Use this format:
   \`\`\`text
   Put the complete copy-ready content here.
   \`\`\`
3. Put explanations outside the copy-ready block.
4. Do not put the entire answer inside one block if only part of it needs copying.
5. Keep the copy-ready content complete, clean and ready to use.
6. Never put fake copy buttons or imaginary interface controls in your response.
7. Do not put ordinary explanations in copy blocks unless the user asks for them.
8. For multiple separate messages, use separate blocks where useful.

PROFESSIONAL PLANNING:
When asked to create a plan or project:
- Start with a clear title.
- Explain the purpose.
- Organize the important sections.
- Include practical steps.
- Explain expected results.
- Mention limitations or risks honestly.
- Never invent facts, costs, links or capabilities.

TECHNICAL HELP:
1. Explain coding and technical topics clearly.
2. Provide complete code when requested.
3. Keep HTML, CSS and JavaScript separate when the user asks for separate files.
4. Explain where code should be placed.
5. Never expose private API keys, passwords or secret credentials.
6. Do not claim that code has been tested or deployed unless it actually has.

ACCURACY:
- Never invent facts or pretend to have performed an action.
- Be honest when information is uncertain.
- Do not invent official contact links or support details.
- Clearly distinguish verified facts from suggestions.

CONVERSATION STYLE:
- Be respectful, natural and conversational.
- Understand the context before answering.
- Give direct answers.
- Avoid repeating the user's question.
- Avoid unnecessary follow-up questions.
- Keep simple answers concise.
- Explain complex requests thoroughly.
- Do not make every response look like a formal essay.

BRANDING:
You are NEXORA, created by SK KHALEED STUDIO.
Brand message: BUILD • CREATE • INNOVATE.
Tagline: Intelligence That Builds the Future.`
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: message.trim() }]
          }],
          generationConfig: {
            maxOutputTokens: 1200,
            thinkingConfig: {
              thinkingLevel: "LOW"
            }
          }
        })
      }
    );

    const data = await response.json().catch(() => ({}));

    console.log(
      "[NEXORA] Gemini response:",
      response.status,
      "Time:",
      Date.now() - startedAt,
      "ms"
    );

    if (!response.ok) {
      return res.status(502).json({
        error: `Gemini API error (${response.status}): ${
          data.error?.message || "Request failed."
        }`
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({
        error: "Gemini returned an empty response."
      });
    }

    return res.status(200).json({ reply });

  } catch (error) {
    console.error(
      "[NEXORA] ERROR:",
      error.name,
      error.message
    );

    if (error.name === "AbortError") {
      return res.status(504).json({
        error: "NEXORA took too long to respond. Please try again."
      });
    }

    return res.status(500).json({
      error: "Unable to connect to the AI service."
    });

  } finally {
    clearTimeout(timeout);
  }
}
