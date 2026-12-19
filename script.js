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

        if (menuBtn) {
            menuBtn.textContent = "☰";
        }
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
            target.scrollIntoView({
                behavior: "smooth"
            });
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

    // Display text safely
    content.textContent = message;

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
        body: JSON.stringify({
            message: message
        })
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

        // Show user message
        addMessage(message, "user");

        chatInput.value = "";

        // Disable controls
        if (sendButton) sendButton.disabled = true;
        chatInput.disabled = true;

        if (chatLoading) {
            chatLoading.hidden = false;
        }

        try {
            // Get AI response
            const reply = await sendToNexora(message);

            // Display AI response
            addMessage(reply, "ai");

        } catch (error) {
            console.error("NEXORA Chat Error:", error);

            addMessage(
                error.message || "Something went wrong. Please try again.",
                "ai"
            );

        } finally {
            if (chatLoading) {
                chatLoading.hidden = true;
            }

            if (sendButton) sendButton.disabled = false;
            chatInput.disabled = false;
            chatInput.focus();
        }
    });
}

// WEBSITE READY
console.log("SK NEXORA AI Website Loaded Successfully!");
console.log("NEXORA Chat Interface Initialized.");
