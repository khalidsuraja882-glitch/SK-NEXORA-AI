
// =====================================
// SK NEXORA AI
// CHAT WORKSPACE SYSTEM
// Powered by SK KHALEED STUDIO
// =====================================

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// =====================================
// MOBILE NAVIGATION
// =====================================

const menuBtn = $("#menuBtn");
const navLinks = $(".nav-links");

menuBtn?.addEventListener("click", () => {
    navLinks?.classList.toggle("show");
    menuBtn.textContent =
        navLinks?.classList.contains("show") ? "✕" : "☰";
});

$$(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks?.classList.remove("show");
        if (menuBtn) menuBtn.textContent = "☰";
    });
});

// =====================================
// COPYRIGHT
// =====================================

const copyright = $(".copyright");

if (copyright) {
    copyright.textContent =
        `© ${new Date().getFullYear()} SK NEXORA AI. All rights reserved.`;
}

// =====================================
// SMOOTH SCROLL
// =====================================

$$('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function(event) {
        const target = document.querySelector(this.getAttribute("href"));

        if (target) {
            event.preventDefault();
            target.scrollIntoView({ behavior: "smooth" });
        }
    });
});

// =====================================
// CHAT WORKSPACE ELEMENTS
// =====================================

const chatForm = $("#chatForm");
const chatInput = $("#chatInput");
const chatMessages = $("#chatMessages");
const chatLoading = $("#chatLoading");
const sendButton = $("#sendButton");
const chatWelcome = $("#chatWelcome");
const newChatButton = $("#newChatButton");
const headerNewChat = $("#headerNewChat");
const sidebarToggle = $("#sidebarToggle");
const workspaceSidebar = $("#workspaceSidebar");
const selectedTool = $("#selectedTool");

const fileInput = $("#fileInput");
const attachButton = $(".attach-button");

let conversationStarted = false;
let isSending = false;
let selectedFile = null;
let activeTool = "chat";

// Stores the latest generated image.
let lastGeneratedImage = null;
// =====================================
// FIREBASE CHAT HISTORY
// =====================================

const nexoraFirebase = window.NEXORA_FIREBASE;

let firebaseUser = null;
let currentConversationId = null;
let conversationHistory = [];
let firebaseReady = false;

const chatHistoryList = $("#chatHistoryList");

// =====================================
// FIREBASE CONVERSATION FUNCTIONS
// =====================================

async function initializeFirebaseChat() {
    try {
        if (!nexoraFirebase) {
            throw new Error("Firebase connection is unavailable.");
        }

        await nexoraFirebase.ready;

        firebaseUser = nexoraFirebase.getCurrentUser();
        firebaseReady = true;

        if (firebaseUser) {
            await loadChatHistoryList();
        } else if (chatHistoryList) {
            chatHistoryList.textContent = "Sign in to save your chats.";
        }

    } catch (error) {
        console.error("Firebase initialization error:", error);

        if (chatHistoryList) {
            chatHistoryList.textContent = "Chat history is unavailable.";
        }
    }
}

// Create a conversation when the user sends the first message.
async function ensureConversation(firstMessage) {
    if (!firebaseReady || !firebaseUser) {
        return null;
    }

    if (currentConversationId) {
        return currentConversationId;
    }

    const title = firstMessage
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60) || "New Chat";

    currentConversationId =
        await nexoraFirebase.createConversation(
            firebaseUser.uid,
            title
        );

    await loadChatHistoryList();

    return currentConversationId;
}

// Save one message to Firestore.
async function saveChatMessage(role, content) {
    if (
        !firebaseReady ||
        !firebaseUser ||
        !currentConversationId ||
        !content
    ) {
        return;
    }

    await nexoraFirebase.saveConversationMessage(
        firebaseUser.uid,
        currentConversationId,
        role,
        content
    );
}

// Merge consecutive messages with the same role.
// Gemini conversation history must alternate user/model roles.
function normalizeConversationHistory(messages) {
    const normalized = [];

    for (const item of messages) {
        if (
            !item ||
            !["user", "assistant"].includes(item.role) ||
            typeof item.content !== "string" ||
            !item.content.trim()
        ) {
            continue;
        }

        const previous = normalized[normalized.length - 1];

        if (previous && previous.role === item.role) {
            previous.content += "\n\n" + item.content;
        } else {
            normalized.push({
                role: item.role,
                content: item.content
            });
        }
    }

    return normalized;
}

// Display saved conversations in the sidebar.
async function loadChatHistoryList() {
    if (!chatHistoryList) return;

    if (!firebaseReady || !firebaseUser) {
        chatHistoryList.textContent = "Sign in to save your chats.";
        return;
    }

    try {
        const conversations =
            await nexoraFirebase.getConversations(firebaseUser.uid);

        chatHistoryList.replaceChildren();

        if (!conversations.length) {
            const empty = document.createElement("p");
            empty.className = "chat-history-empty";
            empty.textContent = "No conversations yet.";
            chatHistoryList.appendChild(empty);
            return;
        }

        conversations.forEach(conversation => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "chat-history-item";
            button.textContent = conversation.title || "New Chat";
            button.dataset.conversationId = conversation.id;

            if (conversation.id === currentConversationId) {
                button.classList.add("active");
            }

            button.addEventListener("click", () => {
                openSavedConversation(conversation.id);
            });

            chatHistoryList.appendChild(button);
        });

    } catch (error) {
        console.error("Unable to load chat history:", error);
        chatHistoryList.textContent = "Unable to load conversations.";
    }
}

// Open an existing conversation.
async function openSavedConversation(conversationId) {
    if (isSending || !firebaseUser || !firebaseReady) return;

    try {
        const messages =
            await nexoraFirebase.getConversationMessages(
                firebaseUser.uid,
                conversationId
            );

        currentConversationId = conversationId;

        conversationHistory = messages
            .filter(item =>
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string"
            )
            .map(item => ({
                role: item.role,
                content: item.content
            }));

        conversationHistory =
            normalizeConversationHistory(conversationHistory);

        if (chatMessages) {
            chatMessages.replaceChildren();
        }

        if (chatWelcome) {
            chatWelcome.hidden = true;
        }

        // Restore saved text messages.
        messages.forEach(item => {
            if (item.role === "user") {
                addMessage(item.content, "user");
            } else if (item.role === "assistant") {
                addMessage(item.content, "ai");
            }
        });

        conversationStarted = messages.length > 0;
        lastGeneratedImage = null;
        selectedFile = null;

        if (fileInput) fileInput.value = "";

        if (filePreview) {
            filePreview.replaceChildren();
            filePreview.hidden = true;
        }

        if (workspaceSidebar) {
            workspaceSidebar.classList.remove("open");
        }

        await loadChatHistoryList();

    } catch (error) {
        console.error("Unable to open conversation:", error);

        addMessage(
            "Unable to open this conversation. Please try again.",
            "ai"
        );
    }
}

// Start a new conversation without deleting old ones.
function resetConversationHistory() {
    currentConversationId = null;
    conversationHistory = [];
}

// Start Firebase after its authentication state is ready.
initializeFirebaseChat();

// =====================================
// TOOL CONFIGURATION
// =====================================

const tools = {
    chat: {
        name: "AI Chat",
        placeholder: "Ask NEXORA anything..."
    },

    image: {
        name: "AI Image",
        placeholder: "Describe the image you want to create..."
    },

    voice: {
        name: "AI Voice",
        placeholder: "Describe your voice-over or narration..."
    },

    coding: {
        name: "AI Coding",
        placeholder: "Describe your coding project or problem..."
    },

    photo: {
        name: "Photo Editor",
        placeholder: "Upload a photo or describe the editing help you need..."
    },

    website: {
        name: "Website Builder",
        placeholder: "Describe the website you want to build..."
    },

    translator: {
        name: "Translator",
        placeholder: "Enter text you want to translate..."
    },

    learning: {
        name: "AI Learning",
        placeholder: "What would you like to learn today?"
    }
};

// =====================================
// NEXORA TOOL INSTRUCTIONS
// =====================================

function prepareToolMessage(message) {
    const instructions = {
        chat: `
You are operating in AI CHAT mode.
Answer naturally, accurately and helpfully.
`,

        image: `
You are operating in AI IMAGE mode.
The user wants an image created.
Treat the user's request below as an image-generation request.
Understand the requested subject, environment, style and details.
`,

        voice: `
You are operating in AI VOICE mode.
Help create voice-over scripts, narration, dialogue,
pronunciation guides and speech content.
Do not claim to generate or play audio.
`,

        coding: `
You are operating in AI CODING mode.
Act as an expert programming teacher and developer.
Explain code clearly, provide complete code when requested,
identify errors and guide the user step by step.
`,

        photo: `
You are operating in PHOTO EDITOR mode.
Help the user understand images and plan photo edits.
When an image is attached, analyze what is actually visible.
Provide practical editing instructions.
Do not claim to have directly edited an image unless
an edited image is actually returned.
`,

        website: `
You are operating in WEBSITE BUILDER mode.
Help the user plan and build professional websites.
Provide organized HTML, CSS and JavaScript code.
Explain where each file and code section belongs.
`,

        translator: `
You are operating in TRANSLATOR mode.
Translate the user's text accurately.
Preserve its original meaning, tone and context.
If the target language is unclear, ask which language is needed.
`,

        learning: `
You are operating in AI LEARNING mode.
Teach patiently using clear explanations and examples.
Break difficult topics into understandable steps.
Adapt your teaching to the user's learning level.
`
    };

    const instruction = instructions[activeTool] || instructions.chat;

    return `
${instruction}

IMPORTANT:
The selected tool is ${tools[activeTool].name}.
Respond to the user's actual request.
Use the same language as the user whenever possible.

USER REQUEST:
${message}
`;
}

// =====================================
// TOOL SELECTION
// =====================================

function selectTool(toolName) {
    const validTool = tools[toolName] ? toolName : "chat";
    const tool = tools[validTool];

    activeTool = validTool;

    if (selectedTool) {
        selectedTool.textContent = tool.name;
    }

    if (chatInput) {
        chatInput.placeholder = tool.placeholder;
    }

    $$(".tool-option").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.tool === validTool
        );
    });

    workspaceSidebar?.classList.remove("open");
    chatInput?.focus();
}

$$(".tool-option").forEach(button => {
    button.addEventListener("click", () => {
        selectTool(button.dataset.tool);
    });
});

// LOAD TOOL FROM URL
const params = new URLSearchParams(window.location.search);
const initialTool = params.get("tool");

if (initialTool && tools[initialTool]) {
    selectTool(initialTool);
} else {
    selectTool("chat");
}

// =====================================
// MOBILE SIDEBAR
// =====================================

sidebarToggle?.addEventListener("click", () => {
    workspaceSidebar?.classList.toggle("open");
});

// =====================================
// COPY SYSTEM
// =====================================

async function copyText(text, button) {
    try {
        await navigator.clipboard.writeText(text);

        button.textContent = "Copied ✓";
        button.classList.add("copied");

        setTimeout(() => {
            button.textContent = "Copy";
            button.classList.remove("copied");
        }, 2000);

    } catch (error) {
        console.error("Copy failed:", error);
        button.textContent = "Copy failed";
    }
}

function createCopyButton(text) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "nexora-copy-button";
    button.textContent = "Copy";

    button.addEventListener("click", () => {
        copyText(text, button);
    });

    return button;
}

// =====================================
// SAFE MARKDOWN RENDERER
// =====================================

function renderInline(text, parent) {
    const pattern =
        /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;

    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(text)) !== null) {
        parent.appendChild(
            document.createTextNode(text.slice(lastIndex, match.index))
        );

        const token = match[0];
        let element;

        if (token.startsWith("`")) {
            element = document.createElement("code");
            element.textContent = token.slice(1, -1);

        } else if (
            token.startsWith("**") ||
            token.startsWith("__")
        ) {
            element = document.createElement("strong");
            element.textContent = token.slice(2, -2);

        } else {
            element = document.createElement("em");
            element.textContent = token.slice(1, -1);
        }

        parent.appendChild(element);
        lastIndex = pattern.lastIndex;
    }

    parent.appendChild(
        document.createTextNode(text.slice(lastIndex))
    );
}

function addMarkdownText(parent, text) {
    const lines = text.split("\n");
    let paragraph = [];
    let list = null;
    let listType = "";

    function flushParagraph() {
        if (!paragraph.length) return;

        const p = document.createElement("p");
        renderInline(paragraph.join(" "), p);
        parent.appendChild(p);
        paragraph = [];
    }

    function closeList() {
        if (list) {
            parent.appendChild(list);
            list = null;
            listType = "";
        }
    }

    for (const line of lines) {
        const heading = line.match(/^(#{1,4})\s+(.+)$/);
        const bullet = line.match(/^\s*[-*+]\s+(.+)$/);
        const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);

        if (heading) {
            flushParagraph();
            closeList();

            const h = document.createElement(
                `h${Math.min(heading[1].length + 1, 5)}`
            );

            renderInline(heading[2], h);
            parent.appendChild(h);
            continue;
        }

        if (bullet || numbered) {
            flushParagraph();

            const type = bullet ? "ul" : "ol";

            if (!list || listType !== type) {
                closeList();
                list = document.createElement(type);
                listType = type;
            }

            const li = document.createElement("li");
            renderInline((bullet || numbered)[1], li);
            list.appendChild(li);
            continue;
        }

        if (!line.trim()) {
            flushParagraph();
            closeList();
            continue;
        }

        closeList();
        paragraph.push(line.trim());
    }

    flushParagraph();
    closeList();
}

function renderMarkdown(content, message) {
    const codePattern =
        /```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g;

    let lastIndex = 0;
    let match;

    while ((match = codePattern.exec(message)) !== null) {
        const normalText = message.slice(lastIndex, match.index);

        if (normalText.trim()) {
            addMarkdownText(content, normalText);
        }

        const wrapper = document.createElement("div");
        wrapper.className = "nexora-copy-block";

        const toolbar = document.createElement("div");
        toolbar.className = "copy-toolbar";

        const label = document.createElement("span");
        label.textContent =
            match[1].toLowerCase() === "text"
                ? "COPY-READY TEXT"
                : (match[1] || "CODE").toUpperCase();

        toolbar.appendChild(label);
        toolbar.appendChild(createCopyButton(match[2].trim()));

        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.textContent = match[2].trim();

        pre.appendChild(code);
        wrapper.appendChild(toolbar);
        wrapper.appendChild(pre);

        content.appendChild(wrapper);

        lastIndex = codePattern.lastIndex;
    }

    const remaining = message.slice(lastIndex);

    if (remaining.trim()) {
        addMarkdownText(content, remaining);
    }
}

// =====================================
// DISPLAY MESSAGES
// =====================================

function addMessage(message, sender) {
    if (!chatMessages) return null;

    const messageElement = document.createElement("div");

    messageElement.className =
        sender === "user"
            ? "message user-message"
            : "message ai-message";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = sender === "user" ? "You" : "N";

    const content = document.createElement("div");
    content.className = "message-content";

    if (sender === "ai") {
        renderMarkdown(content, message);

        const toolbar = document.createElement("div");
        toolbar.className = "ai-message-toolbar";
        toolbar.appendChild(createCopyButton(message));

        content.appendChild(toolbar);

    } else {
        content.textContent = message;
    }

    messageElement.appendChild(avatar);
    messageElement.appendChild(content);

    chatMessages.appendChild(messageElement);

    messageElement.scrollIntoView({
        behavior: "smooth",
        block: "end"
    });

    return messageElement;
}

// =====================================
// TYPEWRITER EFFECT
// =====================================

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function typeResponse(reply) {
    if (!chatMessages) return;

    const messageElement = addMessage("", "ai");
    if (!messageElement) return;

    const content = messageElement.querySelector(".message-content");

    content.querySelector(".ai-message-toolbar")?.remove();

    const display = document.createElement("div");
    display.className = "nexora-stream-content";
    content.appendChild(display);

    const chars = Array.from(reply);
    let visibleText = "";

    for (let i = 0; i < chars.length; i += 5) {
        visibleText += chars.slice(i, i + 5).join("");

        display.replaceChildren();
        renderMarkdown(display, visibleText);

        chatMessages.scrollTop = chatMessages.scrollHeight;

        await wait(18);
    }

    display.replaceChildren();
    renderMarkdown(display, reply);

    const finalToolbar = document.createElement("div");
    finalToolbar.className = "ai-message-toolbar";
    finalToolbar.appendChild(createCopyButton(reply));

    content.appendChild(finalToolbar);
}

// =====================================
// FILE TO BASE64
// =====================================

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            resolve(reader.result.split(",")[1]);
        };

        reader.onerror = () => {
            reject(new Error("Unable to read image."));
        };

        reader.readAsDataURL(file);
    });
}

// =====================================
// SEND TO NEXORA BACKEND
// =====================================

async function sendToNexora(
    message,
    image = null,
    analyzeGeneratedImage = false,
    history = []
) {
    const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            message,
            image,
            analyzeGeneratedImage,
            history: analyzeGeneratedImage ? [] : history
        })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.success) {
        throw new Error(
            data.error || "Unable to connect to NEXORA AI."
        );
    }

    return data;
}

// =====================================
// IMAGE DESCRIPTION GENERATOR
// =====================================

async function generateImageDescription(imageData, originalPrompt) {
    const descriptionRequest = `
The attached image is the image SK NEXORA AI has just generated.

The original user's request was:
${originalPrompt}

Study the actual attached image carefully.

Return exactly these two sections:

NEXORA_INTRO:
Write one short, natural sentence introducing the generated image.

NEXORA_DESCRIPTION:
Describe the actual visible contents of the image.
Mention the main subject, visible clothing or objects,
colors, background and composition when relevant.

IMPORTANT:
- Use the same language as the original user's request.
- If the user wrote Hausa, use natural Hausa.
- Do not claim to see details that are not visible.
- Do not invent names, identities, history or cultural meanings.
- Do not merely repeat the original prompt.
- Keep the introduction short.
- Make the description informative.
- Do not generate another image.
`;

    const result = await sendToNexora(
        descriptionRequest,
        imageData,
        true
    );

    if (result.type !== "chat" || !result.reply) {
        throw new Error("Unable to describe the generated image.");
    }

    const reply = result.reply.trim();

    const introMatch = reply.match(
        /NEXORA_INTRO\s*:\s*([\s\S]*?)(?=NEXORA_DESCRIPTION\s*:|$)/i
    );

    const descriptionMatch = reply.match(
        /NEXORA_DESCRIPTION\s*:\s*([\s\S]*)/i
    );

    let introduction = introMatch?.[1]?.trim() || "";
    let description = descriptionMatch?.[1]?.trim() || "";

    if (!introduction || !description) {
        introduction = "Your image has been generated successfully.";

        description = reply
            .replace(/NEXORA_INTRO\s*:/gi, "")
            .replace(/NEXORA_DESCRIPTION\s*:/gi, "")
            .trim();
    }

    return {
        introduction,
        description
    };
}

// =====================================
// DISPLAY GENERATED IMAGE
// =====================================

function displayGeneratedImage(image, mimeType) {
    const imageURL = `data:${mimeType};base64,${image}`;

    const imageContainer = document.createElement("div");

    imageContainer.className = "nexora-generated-image";

    imageContainer.style.cssText = `
        margin: 12px 0 20px;
        max-width: 520px;
        width: 100%;
    `;

    const generatedImage = document.createElement("img");

    generatedImage.src = imageURL;
    generatedImage.alt = "AI generated image";

    generatedImage.style.cssText = `
        display: block;
        width: 100%;
        height: auto;
        border-radius: 16px;
        border: 1px solid rgba(157, 0, 255, 0.4);
    `;

    const downloadButton = document.createElement("a");

    downloadButton.href = imageURL;
    downloadButton.download = "SK-NEXORA-AI-Image.png";
    downloadButton.textContent = "Download Image";

    downloadButton.style.cssText = `
        display: inline-block;
        margin-top: 12px;
        padding: 11px 18px;
        border-radius: 10px;
        background: #7200ff;
        color: white;
        text-decoration: none;
        font-weight: 600;
    `;

    imageContainer.appendChild(generatedImage);
    imageContainer.appendChild(downloadButton);

    chatMessages.appendChild(imageContainer);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// =====================================
// FILE PREVIEW
// =====================================

const filePreview = document.createElement("div");

filePreview.className = "nexora-file-preview";
filePreview.hidden = true;

chatForm?.parentElement?.insertBefore(
    filePreview,
    chatForm
);

// =====================================
// CHAT FORM SUBMISSION
// =====================================

if (chatForm && chatInput && chatMessages) {
    chatForm.addEventListener("submit", async event => {
        event.preventDefault();

        if (isSending) return;

        const message = chatInput.value.trim();
        const imageFile = selectedFile;

        if (!message && !imageFile) return;

        // VALIDATE UPLOADED IMAGE
        if (imageFile) {
            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(imageFile.type)) {
                addMessage(
                    "Please select a JPG, PNG, or WebP image.",
                    "ai"
                );
                return;
            }

            if (imageFile.size > 3 * 1024 * 1024) {
                addMessage(
                    "Image must be smaller than 3 MB.",
                    "ai"
                );
                return;
            }
        }

        isSending = true;

        if (chatWelcome) chatWelcome.hidden = true;

        addMessage(
            message || "Please analyze this image.",
            "user"
        );

        chatInput.value = "";
        chatInput.style.height = "auto";

        if (sendButton) sendButton.disabled = true;
        chatInput.disabled = true;

        if (chatLoading) chatLoading.hidden = false;

                try {
            // Keep previous messages separate from the current message.
            const historyForRequest =
                normalizeConversationHistory(conversationHistory)
                    .slice(-20);

            const savedUserMessage =
                (message || "Please analyze this image.") +
                (imageFile ? "\n[Image attachment]" : "");

            // Save the user message before contacting the AI.
            try {
                await ensureConversation(
                    message || "Image conversation"
                );

                await saveChatMessage("user", savedUserMessage);

            } catch (saveError) {
                console.error(
                    "Could not save user message:",
                    saveError
                );
            }

            let imageData = null;

            // A NEW USER UPLOAD TAKES PRIORITY.
            if (imageFile) {
                imageData = {
                    mimeType: imageFile.type,
                    data: await fileToBase64(imageFile)
                };

            // OTHERWISE, USE THE LAST GENERATED IMAGE.
            } else if (lastGeneratedImage) {
                imageData = lastGeneratedImage;
            }

            // PREPARE MESSAGE FOR THE SELECTED TOOL.
            const toolMessage = prepareToolMessage(
                message || "Please analyze this image."
            );

                        const result = await sendToNexora(
                toolMessage,
                imageData,
                false,
                historyForRequest
            );

            // =================================
            // AI CHAT RESPONSE
            // =================================

            if (result.type === "chat") {
                if (
                    typeof result.reply !== "string" ||
                    !result.reply.trim()
                ) {
                    throw new Error(
                        "NEXORA returned an empty response."
                    );
                }

                if (chatLoading) chatLoading.hidden = true;

                                await typeResponse(result.reply);

                conversationHistory.push({
                    role: "user",
                    content: savedUserMessage
                });

                conversationHistory.push({
                    role: "assistant",
                    content: result.reply
                });

                conversationHistory =
                    normalizeConversationHistory(conversationHistory);

                try {
                    await saveChatMessage("assistant", result.reply);
                    await loadChatHistoryList();
                } catch (saveError) {
                    console.error(
                        "Could not save NEXORA response:",
                        saveError
                    );
                }
            }

            // =================================
            // AI IMAGE RESPONSE
            // =================================

            else if (result.type === "image") {
                if (!result.image) {
                    throw new Error(
                        "NEXORA did not return an image."
                    );
                }

                const mimeType = result.mimeType || "image/jpeg";

                if (
                    ![
                        "image/png",
                        "image/jpeg",
                        "image/webp"
                    ].includes(mimeType)
                ) {
                    throw new Error(
                        "The generated image format is not supported."
                    );
                }

                // SAVE GENERATED IMAGE FOR FOLLOW-UP QUESTIONS.
                lastGeneratedImage = {
                    mimeType,
                    data: result.image
                };

                try {
                    const imageText = await generateImageDescription(
                        lastGeneratedImage,
                        message
                    );

                    if (chatLoading) chatLoading.hidden = true;

                    await typeResponse(imageText.introduction);
                                        const savedImageResponse =
                        "[Image generated: " +
                        (message || "AI generated image") +
                        "]\n\n" +
                        imageText.introduction +
                        "\n\n" +
                        imageText.description;

                    conversationHistory.push({
                        role: "user",
                        content: savedUserMessage
                    });

                    conversationHistory.push({
                        role: "assistant",
                        content: savedImageResponse
                    });

                    conversationHistory =
                        normalizeConversationHistory(conversationHistory);

                    try {
                        await saveChatMessage(
                            "assistant",
                            savedImageResponse
                        );

                        await loadChatHistoryList();

                    } catch (saveError) {
                        console.error(
                            "Could not save image conversation:",
                            saveError
                        );
                    }

                    displayGeneratedImage(
                        result.image,
                        mimeType
                    );

                    await typeResponse(imageText.description);

                } catch (descriptionError) {
                    console.error(
                        "NEXORA Image Description Error:",
                        descriptionError
                    );

                    if (chatLoading) chatLoading.hidden = true;

                    await typeResponse(
                        "Your image has been generated successfully."
                    );

                    displayGeneratedImage(
                        result.image,
                        mimeType
                    );

                    addMessage(
                        "I could not prepare the image description this time. You can still view and download your image.",
                        "ai"
                    );
                }
            }

            else {
                throw new Error(
                    "NEXORA returned an unknown response type."
                );
            }

            conversationStarted = true;

            // CLEAR UPLOADED ATTACHMENT
            selectedFile = null;

            if (fileInput) {
                fileInput.value = "";
            }

            if (filePreview) {
                filePreview.replaceChildren();
                filePreview.hidden = true;
            }

        } catch (error) {
            console.error("NEXORA Error:", error);

            if (chatLoading) chatLoading.hidden = true;

            addMessage(
                error.message ||
                "Something went wrong. Please try again.",
                "ai"
            );

        } finally {
            isSending = false;

            if (sendButton) sendButton.disabled = false;

            chatInput.disabled = false;
            chatInput.focus();
        }
    });
}

// =====================================
// NEW CHAT
// =====================================

function startNewChat() {
    if (isSending) return;

    if (chatMessages) {
        chatMessages.replaceChildren();
    }

    if (chatWelcome) {
        chatWelcome.hidden = false;
    }

    if (chatInput) {
        chatInput.value = "";
        chatInput.focus();
        chatInput.style.height = "auto";
    }

        conversationStarted = false;
    resetConversationHistory();
    lastGeneratedImage = null;
    selectedFile = null;

    if (fileInput) {
        fileInput.value = "";
    }

    if (filePreview) {
        filePreview.replaceChildren();
        filePreview.hidden = true;
    }

    if (chatLoading) {
        chatLoading.hidden = true;
    }

    if (workspaceSidebar) {
        workspaceSidebar.classList.remove("open");
    }
}

newChatButton?.addEventListener("click", startNewChat);
headerNewChat?.addEventListener("click", startNewChat);

// =====================================
// SUGGESTION CARDS
// =====================================

$$("[data-prompt]").forEach(card => {
    card.addEventListener("click", () => {
        if (!chatInput || isSending) return;

        chatInput.value = card.dataset.prompt || "";
        chatInput.focus();

        chatForm?.requestSubmit();
    });
});

// =====================================
// CHAT INPUT AUTO RESIZE
// =====================================

chatInput?.addEventListener("input", () => {
    chatInput.style.height = "auto";

    chatInput.style.height =
        Math.min(chatInput.scrollHeight, 150) + "px";
});

// =====================================
// FILE ATTACHMENT
// =====================================

fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];

    if (!file) return;

    selectedFile = file;

    filePreview.replaceChildren();
    filePreview.hidden = false;

    const fileName = document.createElement("span");
    fileName.textContent = "📎 " + file.name;

    const removeButton = document.createElement("button");

    removeButton.type = "button";
    removeButton.textContent = "✕";
    removeButton.setAttribute(
        "aria-label",
        "Remove attachment"
    );

    removeButton.addEventListener("click", () => {
        selectedFile = null;
        fileInput.value = "";
        filePreview.replaceChildren();
        filePreview.hidden = true;
    });

    filePreview.append(fileName, removeButton);
});

// =====================================
// INITIALIZE
// =====================================

console.log("SK NEXORA AI Website Loaded Successfully!");
console.log("NEXORA Chat Workspace Initialized.");
console.log("NEXORA All Tools Initialized.");
console.log("NEXORA Generated Image Memory Ready.");
console.log("NEXORA Image Introduction Ready.");
console.log("NEXORA Image Description Ready.");
console.log("NEXORA File Attachment Ready.");
