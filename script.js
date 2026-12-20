
// =====================================
// SK NEXORA AI
// Official Website JavaScript
// Powered by SK KHALEED STUDIO
// =====================================

// MOBILE NAVIGATION
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.querySelector(".nav-links");

if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
        navLinks.classList.toggle("show");
        menuBtn.textContent =
            navLinks.classList.contains("show") ? "✕" : "☰";
    });
}

// CLOSE MOBILE MENU
document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks?.classList.remove("show");
        if (menuBtn) menuBtn.textContent = "☰";
    });
});

// CURRENT YEAR
const copyright = document.querySelector(".copyright");

if (copyright) {
    copyright.textContent =
        `© ${new Date().getFullYear()} SK NEXORA AI. All rights reserved.`;
}

// SMOOTH SCROLL
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function(event) {
        const target = document.querySelector(this.getAttribute("href"));

        if (target) {
            event.preventDefault();
            target.scrollIntoView({ behavior: "smooth" });
        }
    });
});

// =====================================
// SK NEXORA AI CHAT SYSTEM
// =====================================

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatLoading = document.getElementById("chatLoading");
const sendButton = document.getElementById("sendButton");

// COPY TEXT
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

// ADD COPY BLOCK
function addCopyBlock(parent, text) {
    const wrapper = document.createElement("div");
    wrapper.className = "nexora-copy-block";

    const toolbar = document.createElement("div");
    toolbar.className = "copy-toolbar";

    const label = document.createElement("span");
    label.textContent = "COPY-READY TEXT";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "nexora-copy-button";
    button.textContent = "Copy";

    button.addEventListener("click", () => {
        copyText(text, button);
    });

    const pre = document.createElement("pre");
    const code = document.createElement("code");
    code.textContent = text;

    toolbar.appendChild(label);
    toolbar.appendChild(button);
    pre.appendChild(code);

    wrapper.appendChild(toolbar);
    wrapper.appendChild(pre);
    parent.appendChild(wrapper);
}

// DISPLAY AI RESPONSE WITH COPY BLOCKS
function renderAIResponse(content, message) {
    const pattern = /```text\s*([\s\S]*?)```/gi;

    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(message)) !== null) {
        const normalText = message.slice(lastIndex, match.index);

        if (normalText.trim()) {
            const paragraph = document.createElement("p");
            paragraph.className = "nexora-response-text";
            paragraph.textContent = normalText.trim();
            content.appendChild(paragraph);
        }

        addCopyBlock(content, match[1].trim());
        lastIndex = pattern.lastIndex;
    }

    const remainingText = message.slice(lastIndex);

    if (remainingText.trim()) {
        const paragraph = document.createElement("p");
        paragraph.className = "nexora-response-text";
        paragraph.textContent = remainingText.trim();
        content.appendChild(paragraph);
    }

    if (!message.includes("```text")) {
        content.textContent = message;
    }
}

// DISPLAY CHAT MESSAGE
function addMessage(message, sender) {
    if (!chatMessages) return;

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
        renderAIResponse(content, message);
    } else {
        content.textContent = message;
    }

    messageElement.appendChild(avatar);
    messageElement.appendChild(content);

    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// SEND MESSAGE TO GEMINI THROUGH BACKEND
async function sendToNexora(message) {
    const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ message })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.error || "Unable to connect to NEXORA AI."
        );
    }

    if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("NEXORA returned an empty response.");
    }

    return data.reply;
}

// CHAT FORM SUBMISSION
if (chatForm && chatInput && chatMessages) {
    chatForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = chatInput.value.trim();
        if (!message) return;

        addMessage(message, "user");
        chatInput.value = "";

        if (sendButton) sendButton.disabled = true;
        chatInput.disabled = true;

        if (chatLoading) chatLoading.hidden = false;

        try {
            const reply = await sendToNexora(message);
            addMessage(reply, "ai");

        } catch (error) {
            console.error("NEXORA Chat Error:", error);
            addMessage(
                error.message || "Something went wrong. Please try again.",
                "ai"
            );

        } finally {
            if (chatLoading) chatLoading.hidden = true;
            if (sendButton) sendButton.disabled = false;

            chatInput.disabled = false;
            chatInput.focus();
        }
    });
}

// WEBSITE READY
console.log("SK NEXORA AI Website Loaded Successfully!");
console.log("NEXORA Chat Interface Initialized.");
