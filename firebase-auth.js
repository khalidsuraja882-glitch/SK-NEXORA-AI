
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
    getFirestore,
    collection,
    doc,
    addDoc,
    getDocs,
    getDoc,
    query,
    orderBy,
    serverTimestamp,
    setDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    sendPasswordResetEmail,
    onAuthStateChanged,
    signOut,
    updateProfile,
    browserLocalPersistence,
    setPersistence
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
// =====================================
// SK NEXORA AI - FIREBASE AUTHENTICATION
// Powered by SK KHALEED STUDIO
// =====================================

const firebaseConfig = {
    apiKey: "AIzaSyChlRlF4lRQ-dZqWeu6g1yE2tSsXVYw2BA",
    authDomain: "sk-nexora-ai.firebaseapp.com",
    projectId: "sk-nexora-ai",
    storageBucket: "sk-nexora-ai.firebasestorage.app",
    messagingSenderId: "832201102996",
    appId: "1:832201102996:web:c637ad626ca93f09ef4681"
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Keep the user signed in across browser restarts.
await setPersistence(auth, browserLocalPersistence);
const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
    prompt: "select_account"
});

const isWorkspace =
    window.location.pathname.replace(/\/+$/, "") === "/chat";

// =====================================
// SK NEXORA AI - FIRESTORE DATABASE
// =====================================

const authReady = new Promise((resolve, reject) => {
    let unsubscribe;

    unsubscribe = onAuthStateChanged(
        auth,
        (user) => {
            if (unsubscribe) unsubscribe();
            resolve(user);
        },
        reject
    );
});

function verifyUser(uid) {
    const user = auth.currentUser;

    if (!user || !uid || user.uid !== uid) {
        throw new Error("Unauthorized database access.");
    }

    return user;
}

async function createConversation(uid, title = "New Chat") {
    verifyUser(uid);

    const conversationsRef = collection(
        db,
        "users",
        uid,
        "conversations"
    );

    const conversation = await addDoc(conversationsRef, {
        title: String(title).slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    });

    return conversation.id;
}

async function getConversations(uid) {
    verifyUser(uid);

    const conversationsRef = collection(
        db,
        "users",
        uid,
        "conversations"
    );

    const conversationsQuery = query(
        conversationsRef,
        orderBy("updatedAt", "desc")
    );

    const snapshot = await getDocs(conversationsQuery);

    return snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
    }));
}

async function saveConversationMessage(
    uid,
    conversationId,
    role,
    content
) {
    verifyUser(uid);

    if (!["user", "assistant"].includes(role)) {
        throw new Error("Invalid message role.");
    }

    if (typeof content !== "string" || !content.trim()) {
        throw new Error("Message cannot be empty.");
    }

    const conversationRef = doc(
        db,
        "users",
        uid,
        "conversations",
        conversationId
    );

    const conversationSnapshot = await getDoc(conversationRef);

    if (!conversationSnapshot.exists()) {
        throw new Error("Conversation not found.");
    }

    const messagesRef = collection(
        conversationRef,
        "messages"
    );

    await addDoc(messagesRef, {
        role,
        content: content.slice(0, 20000),
        createdAt: serverTimestamp()
    });

    await setDoc(conversationRef, {
        updatedAt: serverTimestamp()
    }, {
        merge: true
    });
}

async function getConversationMessages(uid, conversationId) {
    verifyUser(uid);

    const messagesRef = collection(
        db,
        "users",
        uid,
        "conversations",
        conversationId,
        "messages"
    );

    const messagesQuery = query(
        messagesRef,
        orderBy("createdAt", "asc")
    );

    const snapshot = await getDocs(messagesQuery);

    return snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
    }));
}

// Make Firebase available to the classic script.js file.
window.NEXORA_FIREBASE = {
    auth,
    db,
    ready: authReady,

    getCurrentUser: () => auth.currentUser,

    subscribeAuth: (callback) => {
        return onAuthStateChanged(auth, callback);
    },

    createConversation,
    getConversations,
    saveConversationMessage,
    getConversationMessages
};

// =====================================
// MESSAGE DISPLAY
// =====================================

function showMessage(container, message, type = "error") {
    if (!container) return;

    let box = container.querySelector(".firebase-auth-message");

    if (!box) {
        box = document.createElement("div");
        box.className = "firebase-auth-message";
        box.setAttribute("role", "status");
        box.style.cssText = `
            padding: 12px 14px;
            margin: 12px 0;
            border-radius: 10px;
            font-size: 14px;
            line-height: 1.5;
            overflow-wrap: anywhere;
        `;

        container.prepend(box);
    }

    box.textContent = message;
    box.style.background =
        type === "success"
            ? "rgba(30,180,100,.14)"
            : "rgba(255,70,100,.14)";

    box.style.color =
        type === "success" ? "#65e6a0" : "#ff9aaa";
}

function getErrorMessage(error) {
    const messages = {
        "auth/email-already-in-use":
            "This email is already registered. Please log in.",
        "auth/invalid-email":
            "Please enter a valid email address.",
        "auth/weak-password":
            "Your password is too weak. Use at least 8 characters.",
        "auth/user-not-found":
            "No account was found with this email.",
        "auth/wrong-password":
            "The password is incorrect. Please try again.",
        "auth/invalid-credential":
            "The email or password is incorrect.",
        "auth/too-many-requests":
            "Too many attempts. Please wait and try again.",
        "auth/popup-closed-by-user":
            "Google sign-in was closed before completion.",
        "auth/popup-blocked":
            "Your browser blocked the Google sign-in popup. Allow popups and try again.",
        "auth/unauthorized-domain":
            "This website domain is not authorized in Firebase.",
        "auth/network-request-failed":
            "Network connection failed. Check your internet and try again."
    };

    return messages[error.code] ||
        "Something went wrong. Please try again.";
}

function setButtonLoading(button, loading, originalText) {
    if (!button) return;

    button.disabled = loading;
    button.style.opacity = loading ? "0.65" : "1";
    button.style.cursor = loading ? "wait" : "pointer";

    if (loading) {
        button.textContent = "Please wait...";
    } else {
        button.textContent = originalText;
    }
}

function goToWorkspace() {
    window.location.assign("/chat");
}

// =====================================
// SIGN UP
// =====================================

const signupForm = document.getElementById("signupForm");

signupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirmPassword =
        document.getElementById("confirmPassword").value;
    const terms = document.getElementById("acceptTerms").checked;

    const button = signupForm.querySelector('button[type="submit"]');
    const container = signupForm.closest(".auth-container");
    const originalText = button.textContent;

    if (password !== confirmPassword) {
        showMessage(container, "Your passwords do not match.");
        return;
    }

    if (password.length < 8) {
        showMessage(container, "Password must contain at least 8 characters.");
        return;
    }

    if (!terms) {
        showMessage(container, "Please accept the Terms and Privacy Policy.");
        return;
    }

    setButtonLoading(button, true, originalText);

    try {
        const result = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        await updateProfile(result.user, {
            displayName: name
        });

        goToWorkspace();

    } catch (error) {
        showMessage(container, getErrorMessage(error));
        setButtonLoading(button, false, originalText);
    }
});

// =====================================
// EMAIL LOGIN
// =====================================

const loginForm = document.getElementById("loginForm");

loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const button = loginForm.querySelector('button[type="submit"]');
    const container = loginForm.closest(".auth-container");
    const originalText = button.textContent;

    setButtonLoading(button, true, originalText);

    try {
        await signInWithEmailAndPassword(auth, email, password);
        goToWorkspace();

    } catch (error) {
        showMessage(container, getErrorMessage(error));
        setButtonLoading(button, false, originalText);
    }
});

// =====================================
// GOOGLE LOGIN / SIGN UP
// =====================================

async function signInWithGoogle(button) {
    if (!button) return;

    const container = button.closest(".auth-container");
    const originalText = button.textContent;

    setButtonLoading(button, true, originalText);

    try {
        await signInWithPopup(auth, googleProvider);
        goToWorkspace();

    } catch (error) {
        showMessage(container, getErrorMessage(error));
        setButtonLoading(button, false, originalText);
    }
}

document.getElementById("signupGoogleButton")
    ?.addEventListener("click", function () {
        signInWithGoogle(this);
    });

document.getElementById("loginGoogleButton")
    ?.addEventListener("click", function () {
        signInWithGoogle(this);
    });

// =====================================
// FORGOT PASSWORD
// =====================================

const forgotForm = document.getElementById("forgotForm");

forgotForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("resetEmail").value.trim();

    const button = forgotForm.querySelector('button[type="submit"]');
    const container = forgotForm.closest(".auth-container");
    const originalText = button.textContent;

    setButtonLoading(button, true, originalText);

    try {
        await sendPasswordResetEmail(auth, email);

        showMessage(
            container,
            "If an account exists for this email, a password reset link has been sent. Check your inbox.",
            "success"
        );

        setButtonLoading(button, false, originalText);

    } catch (error) {
        showMessage(container, getErrorMessage(error));
        setButtonLoading(button, false, originalText);
    }
});

// =====================================
// USER PROFILE DISPLAY
// =====================================

function updateProfileDisplay(user) {
    const name = user.displayName || "My Account";
    const email = user.email || "Personal account";

    const profileButton = document.getElementById("profileButton");

    if (profileButton) {
        const details = profileButton.querySelector(".profile-details");
        const avatar = profileButton.querySelector(".profile-avatar");

        if (details) {
            details.innerHTML = "";

            const nameElement = document.createElement("b");
            nameElement.textContent = name;

            const emailElement = document.createElement("small");
            emailElement.textContent = email;

            details.append(nameElement, emailElement);
        }

        if (avatar) {
            avatar.textContent = name
                .split(" ")
                .map(part => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
        }
    }

    const navActions = document.querySelector(".nav-actions");

    if (navActions && !document.getElementById("firebaseLogoutButton")) {
        const logoutButton = document.createElement("button");

        logoutButton.id = "firebaseLogoutButton";
        logoutButton.type = "button";
        logoutButton.className = "login-btn";
        logoutButton.textContent = "Logout";

        logoutButton.addEventListener("click", logoutUser);
        navActions.appendChild(logoutButton);
    }

    const sidebarBottom = document.querySelector(".sidebar-bottom");

    if (sidebarBottom &&
        !document.getElementById("firebaseWorkspaceLogout")) {

        const logoutButton = document.createElement("button");

        logoutButton.id = "firebaseWorkspaceLogout";
        logoutButton.type = "button";
        logoutButton.textContent = "↪ Log Out";
        logoutButton.style.cssText = `
            width: 100%;
            padding: 12px;
            margin-top: 10px;
            border: 1px solid rgba(255,255,255,.12);
            border-radius: 10px;
            background: rgba(255,255,255,.05);
            color: #fff;
            cursor: pointer;
            text-align: left;
        `;

        logoutButton.addEventListener("click", logoutUser);
        sidebarBottom.appendChild(logoutButton);
    }
}

// =====================================
// LOG OUT
// =====================================

async function logoutUser() {
    try {
        await signOut(auth);
        window.location.assign("/");
    } catch (error) {
        alert(getErrorMessage(error));
    }
}

// =====================================
// AUTHENTICATION STATE
// =====================================

onAuthStateChanged(auth, (user) => {
    if (isWorkspace) {
        if (!user) {
            window.location.replace("/");
            return;
        }

        updateProfileDisplay(user);
        return;
    }

    if (user) {
        document.querySelectorAll(".auth-screen").forEach(screen => {
            screen.hidden = true;
        });

        const website = document.getElementById("mainWebsite");

        if (website) {
            website.hidden = false;
        }
    }
});
