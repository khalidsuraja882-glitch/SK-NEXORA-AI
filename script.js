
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

// CLOSE MENU AFTER CLICKING A LINK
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

// WELCOME MESSAGE
console.log("SK NEXORA AI Website Loaded Successfully!");
console.log("Intelligence That Builds the Future.");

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
