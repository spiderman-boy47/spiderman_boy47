
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";

import {
    getAuth,
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// FIREBASE CONFIG — keep your existing project
const firebaseConfig = {
    apiKey: "AIzaSyC0uTIM6nDkjZQ8frEmbzVVTUjiUdkQdAI",
    authDomain: "robloxgameshop-72965.firebaseapp.com",
    projectId: "robloxgameshop-72965",
    storageBucket: "robloxgameshop-72965.firebasestorage.app",
    messagingSenderId: "917137104545",
    appId: "1:917137104545:web:5a91f39c88913c31861ae0",
    measurementId: "G-0BDB4ZBJ6D"
};

const app = getApps().length
    ? getApp()
    : initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

// CUSTOMER ID
let customerId = localStorage.getItem("customerId");

if (!customerId) {
    customerId = crypto.randomUUID();
    localStorage.setItem("customerId", customerId);
}

let username = (localStorage.getItem("username") || "").trim();
let isSending = false;
let unsubscribeMessages = null;

// PAGE ELEMENTS
const messagesDiv = document.getElementById("messages");
const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

const usernameBox = document.getElementById("usernameBox");
const usernameInput = document.getElementById("usernameInput");
const chatBox = document.getElementById("chatBox");

const saveNameButton =
    document.getElementById("saveNameButton") ||
    document.getElementById("saveUsernameButton");

const changeUsernameButton =
    document.getElementById("changeUsernameButton");

if (!messagesDiv || !input || !sendButton) {
    console.error(
        "Chat page needs #messages, #messageInput and #sendButton."
    );
} else {

    // MESSAGE AREA
    // Constrain the message list to its existing container.
    Object.assign(messagesDiv.style, {
        width: "100%",
        maxWidth: "100%",
        minWidth: "0",
        boxSizing: "border-box",
        overflowX: "hidden",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        gap: "14px",
        padding: "10px",
        overscrollBehavior: "contain"
    });

    // USERNAME SCREEN
    function showUsernameBox() {
        if (usernameBox) {
            usernameBox.style.display = "block";
        }

        if (chatBox) {
            chatBox.style.display = "none";
        }

        if (usernameInput) {
            usernameInput.value = username;
            usernameInput.focus();
        }
    }

    function showChatBox() {
        if (usernameBox) {
            usernameBox.style.display = "none";
        }

        if (chatBox) {
            chatBox.style.display = "block";
        }
    }

    if (usernameInput) {
        usernameInput.value = username;
    }

    if (usernameBox && !username) {
        showUsernameBox();
    } else {
        showChatBox();
    }

    if (saveNameButton) {
        saveNameButton.addEventListener("click", function (event) {
            event.preventDefault();

            const newUsername = usernameInput
                ? usernameInput.value.trim()
                : "";

            if (!newUsername) {
                alert("Please enter your Roblox username.");
                return;
            }

            username = newUsername;
            localStorage.setItem("username", username);
            showChatBox();
        });
    }

    if (changeUsernameButton) {
        changeUsernameButton.addEventListener("click", function (event) {
            event.preventDefault();
            showUsernameBox();
        });
    }

    // DISPLAY MESSAGES
    function loadMessages() {
        if (unsubscribeMessages) {
            unsubscribeMessages();
            unsubscribeMessages = null;
        }

        const messagesQuery = query(
            collection(db, "conversations"),
            where("customerId", "==", customerId),
            orderBy("timestamp")
        );

        unsubscribeMessages = onSnapshot(
            messagesQuery,
            function (snapshot) {
                // Rebuild from the current snapshot so messages
                // do not accumulate from repeated renders.
                messagesDiv.replaceChildren();

                snapshot.forEach(function (messageDoc) {
                    const data = messageDoc.data();
                    const isSeller = data.sender === "admin";

                    // Full-width row; bubble aligns left or right.
                    const wrapper = document.createElement("div");

                    Object.assign(wrapper.style, {
                        display: "flex",
                        justifyContent: isSeller
                            ? "flex-start"
                            : "flex-end",
                        alignItems: "flex-start",
                        width: "100%",
                        maxWidth: "100%",
                        minWidth: "0",
                        flex: "0 0 auto",
                        boxSizing: "border-box",
                        overflow: "hidden"
                    });

                    // MESSAGE CARD
                    // Keep bubbles wide enough to read even
                    // when the message contains only a few words.
                    const bubble = document.createElement("div");
                    bubble.className = "chatBubble";

                    Object.assign(bubble.style, {
                        display: "block",
                        flex: "0 1 560px",
                        width: "80%",
                        maxWidth: "560px",
                        minWidth: "0",
                        boxSizing: "border-box",
                        padding: "16px 18px",
                        border: "1px solid rgba(255,255,255,0.22)",
                        borderRadius: isSeller
                            ? "18px 18px 18px 5px"
                            : "18px 18px 5px 18px",
                        background: isSeller
                            ? "linear-gradient(135deg, #00e5d4, #00b8c8)"
                            : "linear-gradient(135deg, #7657ff, #d65bea)",
                        color: isSeller ? "#07333b" : "#ffffff",
                        fontFamily: "Arial, Helvetica, sans-serif",
                        fontSize: "16px",
                        lineHeight: "1.5",
                        textAlign: "left",
                        whiteSpace: "normal",
                        overflowWrap: "anywhere",
                        wordBreak: "normal",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.18)"
                    });

                    // SENDER
                    const sender = document.createElement("div");
                    sender.textContent = isSeller ? "Seller" : "You";

                    Object.assign(sender.style, {
                        fontWeight: "700",
                        fontSize: "14px",
                        lineHeight: "1.4",
                        marginBottom: "10px",
                        color: isSeller ? "#07333b" : "#ffffff"
                    });

                    // MESSAGE TEXT
                    const messageText = document.createElement("div");
                    messageText.textContent = data.message || "";

                    Object.assign(messageText.style, {
                        display: "block",
                        width: "100%",
                        maxWidth: "100%",
                        minWidth: "0",
                        boxSizing: "border-box",
                        padding: "10px 12px",
                        borderRadius: "14px",
                        background: isSeller
                            ? "rgba(20, 45, 53, 0.32)"
                            : "rgba(29, 18, 65, 0.45)",
                        color: "#ffffff",
                        fontSize: "16px",
                        lineHeight: "1.5",
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        wordBreak: "normal"
                    });

                    // MESSAGE TIME
                    const time = document.createElement("small");
                    const timestamp = data.timestamp;

                    if (timestamp && typeof timestamp.toDate === "function") {
                        time.textContent =
                            timestamp.toDate().toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit"
                            });
                    } else {
                        time.textContent = "Sending...";
                    }

                    Object.assign(time.style, {
                        display: "block",
                        marginTop: "10px",
                        fontSize: "12px",
                        lineHeight: "1.4",
                        color: isSeller
                            ? "rgba(7, 51, 59, 0.9)"
                            : "#f3e7ff"
                    });

                    bubble.append(sender, messageText, time);
                    wrapper.appendChild(bubble);
                    messagesDiv.appendChild(wrapper);
                });

                // Keep the newest messages visible.
                messagesDiv.scrollTop = messagesDiv.scrollHeight;
            },
            function (error) {
                console.error("Could not load chat messages:", error);
            }
        );
    }

    // SEND CUSTOMER MESSAGE
    async function sendMessage(event) {
        if (event) {
            event.preventDefault();
        }

        if (isSending) return;

        const message = input.value.trim();
        if (!message) return;

        username = (localStorage.getItem("username") || "").trim();

        if (!username && usernameInput) {
            showUsernameBox();
            alert("Please save your Roblox username first.");
            return;
        }

        if (!username) {
            const enteredUsername = prompt(
                "Enter your Roblox username:"
            );

            if (!enteredUsername || !enteredUsername.trim()) {
                return;
            }

            username = enteredUsername.trim();
            localStorage.setItem("username", username);
        }

        isSending = true;
        sendButton.disabled = true;

        try {
            await addDoc(collection(db, "conversations"), {
                customerId: customerId,
                username: username,
                sender: "customer",
                message: message,
                unread: true,
                timestamp: serverTimestamp()
            });

            input.value = "";
        } catch (error) {
            console.error("Could not send customer message:", error);
            alert("Message failed to send. Please try again.");
        } finally {
            isSending = false;
            sendButton.disabled = false;
            input.focus();
        }
    }

    sendButton.addEventListener("click", sendMessage);

    input.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
            sendMessage(event);
        }
    });

    // START CHAT
    signInAnonymously(auth)
        .then(function () {
            loadMessages();
        })
        .catch(function (error) {
            console.error("Chat sign-in failed:", error);
            alert("Chat could not start. Please refresh and try again.");
        });

    // CLEAN UP LISTENER WHEN LEAVING THE PAGE
    window.addEventListener("pagehide", function () {
        if (unsubscribeMessages) {
            unsubscribeMessages();
            unsubscribeMessages = null;
        }
    });
}
