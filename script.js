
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

// Stores the latest generated image for follow-up questions.
let lastGeneratedImage = null;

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
        placeholder: "Describe what you want NEXORA Voice to do..."
    },
    coding: {
        name: "AI Coding",
        placeholder: "Describe your coding project or problem..."
    },
    photo: {
        name: "Photo Editor",
        placeholder: "Describe the photo editing help you need..."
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

function selectTool(toolName) {
    const tool = tools[toolName] || tools.chat;

    if (selectedTool) {
        selectedTool.textContent = tool.name;
    }

    if (chatInput) {
        chatInput.placeholder = tool.placeholder;
    }

    $$(".tool-option").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.tool === toolName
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

async function sendToNexora(message, image = null) {
    const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ message, image })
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
The image attached is the image SK NEXORA AI has just generated.

The original user's request was:
"${originalPrompt}"

Study the actual attached image carefully.

Return exactly these two sections:

NEXORA_INTRO:
Write a short, natural sentence introducing the generated image.
Make it sound like a helpful AI assistant presenting its result.

NEXORA_DESCRIPTION:
Describe the actual visible contents of the image in a useful,
natural way. Mention the main subject, visible clothing or objects,
colors, background and composition when relevant.

IMPORTANT:
- Use the same language as the original user's request.
- If the user wrote Hausa, use natural Hausa.
- Do not claim to see details that are not visible.
- Do not invent names, identities, history or cultural meanings.
- Do not repeat the original prompt as if it were image analysis.
- Keep the introduction short.
- Make the description informative but not unnecessarily long.
- Do not generate another image.
`;

    const result = await sendToNexora(
        descriptionRequest,
        imageData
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

    // FALLBACK IF GEMINI DOES NOT FOLLOW THE FORMAT.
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

            const result = await sendToNexora(
                message || "Please analyze this image.",
                imageData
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

                // SHOW IMAGE INTRODUCTION AND DESCRIPTION.
                try {
                    const imageText = await generateImageDescription(
                        lastGeneratedImage,
                        message
                    );

                    if (chatLoading) chatLoading.hidden = true;

                    // INTRODUCTION ABOVE THE IMAGE.
                    await typeResponse(imageText.introduction);

                    // GENERATED IMAGE IN THE MIDDLE.
                    displayGeneratedImage(
                        result.image,
                        mimeType
                    );

                    // DESCRIPTION BELOW THE IMAGE.
                    await typeResponse(imageText.description);

                } catch (descriptionError) {
                    console.error(
                        "NEXORA Image Description Error:",
                        descriptionError
                    );

                    if (chatLoading) chatLoading.hidden = true;

                    // STILL DISPLAY THE GENERATED IMAGE
                    // EVEN IF THE DESCRIPTION REQUEST FAILS.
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
    }

    // RESET CONVERSATION AND IMAGE MEMORY.
    conversationStarted = false;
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
        if (!chatInput) return;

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

const filePreview = document.createElement("div");

filePreview.className = "nexora-file-preview";
filePreview.hidden = true;

chatForm?.parentElement?.insertBefore(
    filePreview,
    chatForm
);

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
console.log("NEXORA Generated Image Memory Ready.");
console.log("NEXORA Image Introduction Ready.");
console.log("NEXORA Image Description Ready.");
console.log("NEXORA File Attachment Ready.");
