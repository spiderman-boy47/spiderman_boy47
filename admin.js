
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp,
    updateDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";


// =====================================
// FIREBASE
// =====================================

const firebaseConfig = {
    apiKey: "AIzaSyC0uTIM6nDkjZQ8frEmbzVVTUjiUdkQdAI",
    authDomain: "robloxgameshop-72965.firebaseapp.com",
    projectId: "robloxgameshop-72965",
    storageBucket: "robloxgameshop-72965.firebasestorage.app",
    messagingSenderId: "917137104545",
    appId: "1:917137104545:web:5a91f39c88913c31861ae0",
    measurementId: "G-0BDB4ZBJ6D"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const ADMIN_UID = "q96EhAlVILSFUEmnZifSvl94V4S2";


// =====================================
// HTML ELEMENTS
// =====================================

const adminLogin = document.getElementById("adminLogin");
const adminPanel = document.getElementById("adminPanel");
const loginForm = document.getElementById("adminLoginForm");
const loginEmail = document.getElementById("adminEmail");
const loginPassword = document.getElementById("adminPassword");
const loginButton = document.getElementById("adminLoginButton");
const loginError = document.getElementById("loginError");
const logoutButton = document.getElementById("adminLogout");

const customerList = document.getElementById("customerList");
const chatArea = document.getElementById("chatArea");
const selectedCustomerName =
    document.getElementById("selectedCustomerName");
const adminMessages = document.getElementById("adminMessages");
const adminInput = document.getElementById("adminInput");
const replyButton = document.getElementById("replyButton");
const backCustomers = document.getElementById("backCustomers");
const searchCustomer = document.getElementById("searchCustomer");


// =====================================
// VARIABLES
// =====================================

let isAdmin = false;
let selectedCustomer = null;
let unsubscribeCustomers = null;
let unsubscribeMessages = null;
let isSendingReply = false;

let customersData = [];
const markingRead = new Set();


// =====================================
// STOP FIRESTORE LISTENERS
// =====================================

function stopListeners() {

    if (unsubscribeCustomers) {
        unsubscribeCustomers();
        unsubscribeCustomers = null;
    }

    if (unsubscribeMessages) {
        unsubscribeMessages();
        unsubscribeMessages = null;
    }

    selectedCustomer = null;
    customersData = [];
    markingRead.clear();

    if (adminMessages) {
        adminMessages.replaceChildren();
    }

    if (chatArea) {
        chatArea.style.display = "none";
    }

    if (customerList) {
        customerList.style.display = "block";
        customerList.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Customers";

        customerList.appendChild(heading);
    }
}


// =====================================
// ADMIN LOGIN
// =====================================

if (loginForm && loginEmail && loginPassword && loginButton) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (loginError) {
            loginError.textContent = "";
        }

        loginButton.disabled = true;

        try {

            const credential = await signInWithEmailAndPassword(
                auth,
                loginEmail.value.trim(),
                loginPassword.value
            );

            if (credential.user.uid !== ADMIN_UID) {

                await signOut(auth);

                const errorMessage =
                    "This account is not authorized to access the admin page.";

                if (loginError) {
                    loginError.textContent = errorMessage;
                } else {
                    alert(errorMessage);
                }
            }

        } catch (error) {

            console.error("Admin login failed:", error);

            if (loginError) {
                loginError.textContent =
                    "Login failed. Check your email and password, then try again.";
            } else {
                alert("Login failed. Please check your login details.");
            }

        } finally {

            loginButton.disabled = false;

        }

    });

}


// =====================================
// LOGOUT
// =====================================

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        try {

            await signOut(auth);

        } catch (error) {

            console.error("Logout failed:", error);
            alert("Could not log out. Please try again.");

        }

    });

}


// =====================================
// CHECK ADMIN ACCOUNT
// =====================================

onAuthStateChanged(auth, (user) => {

    stopListeners();

    isAdmin = Boolean(user && user.uid === ADMIN_UID);

    if (adminLogin) {
        adminLogin.style.display = isAdmin ? "none" : "block";
    }

    if (adminPanel) {
        adminPanel.style.display = isAdmin ? "block" : "none";
    }

    if (!isAdmin) {

        if (user) {
            signOut(auth).catch((error) => {
                console.error("Could not sign out:", error);
            });
        }

        return;
    }

    loadCustomers();

});


// =====================================
// LOAD CUSTOMER CONVERSATIONS
// =====================================

function loadCustomers() {

    if (!isAdmin || !customerList) return;

    if (unsubscribeCustomers) {
        unsubscribeCustomers();
    }

    unsubscribeCustomers = onSnapshot(
        collection(db, "conversations"),

        (snapshot) => {

            if (!isAdmin) return;

            const customerMap = new Map();

            snapshot.forEach((messageDoc) => {

                const data = messageDoc.data();

                if (!data.customerId) return;

                const customerId = String(data.customerId);

                if (!customerMap.has(customerId)) {

                    customerMap.set(customerId, {
                        id: customerId,
                        username: customerId,
                        lastMessage: "",
                        lastTime: -1,
                        unread: false
                    });

                }

                const customer = customerMap.get(customerId);

                if (data.username) {
                    customer.username = String(data.username);
                }

                const messageTime =
                    data.timestamp?.toMillis?.() ?? 0;

                if (
                    data.message &&
                    messageTime >= customer.lastTime
                ) {

                    customer.lastMessage = String(data.message);
                    customer.lastTime = messageTime;

                }

                if (
                    data.sender === "customer" &&
                    data.unread === true
                ) {

                    customer.unread = true;

                }

            });

            customersData = Array.from(customerMap.values());

            renderCustomers();

        },

        (error) => {

            console.error("Customer list error:", error);
            alert("Could not load customers: " + error.message);

        }
    );

}


// =====================================
// DISPLAY CUSTOMER LIST
// =====================================

function renderCustomers() {

    if (!customerList) return;

    customerList.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Customers";

    customerList.appendChild(heading);

    const searchText = String(searchCustomer?.value || "")
        .trim()
        .toLowerCase();

    const filteredCustomers = customersData
        .filter((customer) =>
            customer.username.toLowerCase().includes(searchText)
        )
        .sort((a, b) => b.lastTime - a.lastTime);

    if (filteredCustomers.length === 0) {

        const message = document.createElement("p");
        message.textContent = "No customers found yet.";

        customerList.appendChild(message);
        return;

    }

    filteredCustomers.forEach((customer) => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "customerBtn";
        button.style.width = "100%";

        const name = document.createElement("span");

        name.style.fontWeight = "bold";

        name.textContent =
            `${customer.unread ? "🔴 " : ""}👤 ${customer.username}`;

        const preview = document.createElement("span");

        preview.style.cssText =
            "display:block;font-size:12px;margin-top:5px;" +
            "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";

        preview.textContent =
            customer.lastMessage || "No messages yet";

        button.append(name, preview);

        button.addEventListener("click", () => {
            openChat(customer.id, customer.username);
        });

        customerList.appendChild(button);

    });

}

if (searchCustomer) {
    searchCustomer.addEventListener("input", renderCustomers);
}


// =====================================
// FORMAT MESSAGE DATE
// =====================================

function formatMessageDate(timestamp) {

    if (!timestamp || typeof timestamp.toDate !== "function") {
        return "Sending...";
    }

    return timestamp.toDate().toLocaleString([], {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });

}


// =====================================
// CREATE MESSAGE BUBBLE
// =====================================

function createMessageBubble(data, timestamp) {

    // Main message wrapper
    const wrapper = document.createElement("div");

    wrapper.style.cssText = `
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 100%;
        margin: 18px 0;
        text-align: center;
        box-sizing: border-box;
    `;


    // Sender name
    const sender = document.createElement("strong");

    sender.textContent =
        data.sender === "admin" ? "Seller" : "Customer";

    sender.style.cssText = `
        display: block;
        margin-bottom: 7px;
        color: #ffffff;
        font-size: 15px;
        font-weight: 800;
        text-align: center;
    `;


    // Actual message bubble
    const bubble = document.createElement("div");

    bubble.className = "chatBubble";

    bubble.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;

        width: 85%;
        max-width: 85%;
        min-height: 55px;

        padding: 15px 22px;
        box-sizing: border-box;

        border-radius: 16px;

        font-size: 17px;
        line-height: 1.5;
        text-align: center;

        color: #ffffff;

        overflow-wrap: anywhere;
        word-break: break-word;

        border: 1px solid rgba(255,255,255,0.18);
        box-shadow: 0 3px 10px rgba(0,0,0,0.15);
    `;

    // Seller and customer colors
    bubble.style.background =
        data.sender === "admin"
            ? "linear-gradient(135deg, #00e5ff, #00b8d4)"
            : "linear-gradient(135deg, #7457ff, #a855f7)";


    // Actual message text
    const messageText = document.createElement("div");

    messageText.textContent = data.message || "";
    messageText.style.whiteSpace = "pre-wrap";
    messageText.style.width = "100%";


    // Date and time below message
    const time = document.createElement("strong");

    time.textContent = formatMessageDate(timestamp);

    time.style.cssText = `
        display: block;
        margin-top: 7px;
        color: #ffffff;
        font-size: 12px;
        font-weight: 800;
        text-align: center;
    `;


    // Build message
    bubble.appendChild(messageText);

    wrapper.appendChild(sender);
    wrapper.appendChild(bubble);
    wrapper.appendChild(time);

    return wrapper;

}


// =====================================
// OPEN A CUSTOMER CHAT
// =====================================

function openChat(customerId, username) {

    if (
        !isAdmin ||
        !customerList ||
        !chatArea ||
        !adminMessages
    ) {
        return;
    }

    selectedCustomer = customerId;

    if (unsubscribeMessages) {
        unsubscribeMessages();
        unsubscribeMessages = null;
    }

    markingRead.clear();

    customerList.style.display = "none";
    chatArea.style.display = "block";

    adminMessages.replaceChildren();

    // Center all messages in the conversation
    adminMessages.style.display = "flex";
    adminMessages.style.flexDirection = "column";
    adminMessages.style.alignItems = "stretch";

    if (selectedCustomerName) {
        selectedCustomerName.textContent = "👤 " + username;
    }

    const messagesQuery = query(
        collection(db, "conversations"),
        where("customerId", "==", customerId),
        orderBy("timestamp")
    );

    unsubscribeMessages = onSnapshot(
        messagesQuery,

        (snapshot) => {

            if (
                !isAdmin ||
                selectedCustomer !== customerId
            ) {
                return;
            }

            adminMessages.replaceChildren();

            snapshot.forEach((messageDoc) => {

                const data = messageDoc.data();

                const messageElement = createMessageBubble(
                    data,
                    data.timestamp
                );

                adminMessages.appendChild(messageElement);


                // Mark incoming customer messages as read
                if (
                    data.sender === "customer" &&
                    data.unread === true &&
                    !markingRead.has(messageDoc.id)
                ) {

                    markingRead.add(messageDoc.id);

                    updateDoc(messageDoc.ref, {
                        unread: false
                    })
                        .catch((error) => {

                            console.error(
                                "Could not mark message as read:",
                                error
                            );

                        })
                        .finally(() => {

                            markingRead.delete(messageDoc.id);

                        });

                }

            });

            adminMessages.scrollTop =
                adminMessages.scrollHeight;

        },

        (error) => {

            console.error("Message listener error:", error);
            alert("Could not load messages: " + error.message);

        }
    );

}


// =====================================
// BACK TO CUSTOMER LIST
// =====================================

if (backCustomers) {

    backCustomers.addEventListener("click", () => {

        if (!isAdmin) return;

        if (unsubscribeMessages) {
            unsubscribeMessages();
            unsubscribeMessages = null;
        }

        selectedCustomer = null;
        markingRead.clear();

        if (chatArea) {
            chatArea.style.display = "none";
        }

        if (customerList) {
            customerList.style.display = "block";
        }

        if (adminMessages) {
            adminMessages.replaceChildren();
        }

    });

}


// =====================================
// SEND SELLER REPLY
// =====================================

async function sendReply(event) {

    if (event) {
        event.preventDefault();
    }

    if (isSendingReply) return;

    if (
        !isAdmin ||
        !auth.currentUser ||
        auth.currentUser.uid !== ADMIN_UID
    ) {

        alert("Please log in with the authorized admin account.");
        return;

    }

    if (!selectedCustomer) {

        alert("Select a customer first.");
        return;

    }

    if (!adminInput || !replyButton) return;

    const message = adminInput.value.trim();

    if (!message) return;

    isSendingReply = true;
    replyButton.disabled = true;

    try {

        await addDoc(collection(db, "conversations"), {

            customerId: selectedCustomer,
            sender: "admin",
            message: message,
            unread: false,
            unreadForCustomer: true,
            timestamp: serverTimestamp()

        });

        adminInput.value = "";

    } catch (error) {

        console.error("Could not send seller reply:", error);

        alert("Could not send reply: " + error.message);

    } finally {

        isSendingReply = false;
        replyButton.disabled = false;
        adminInput.focus();

    }

}


// =====================================
// REPLY BUTTON AND ENTER KEY
// =====================================

if (replyButton) {
    replyButton.addEventListener("click", sendReply);
}

if (adminInput) {

    adminInput.addEventListener("keydown", (event) => {

        if (event.key === "Enter" && !event.shiftKey) {
            sendReply(event);
        }

    });

}
