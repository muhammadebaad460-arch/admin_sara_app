
import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { auth, db } from "firebase.js";

import {
    collection,
    onSnapshot,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const ADMIN_EMAIL = "muhammadebaad460@gmail.com";

// ======================================
// HELPER FUNCTIONS
// ======================================

function getResponseDate(data) {
    if (data.createdAt && typeof data.createdAt.toDate === "function") {
        return data.createdAt.toDate();
    }

    return null;
}

function formatDate(date) {
    return date ? date.toLocaleDateString() : "Pending";
}

function formatTime(date) {
    return date ? date.toLocaleTimeString() : "Pending";
}

// ======================================
// DISPLAY DASHBOARD DATA
// ======================================

function displayResponses(documents) {

    const totalElement = document.getElementById("totalResponses");
    const acceptedElement = document.getElementById("acceptedResponses");
    const declinedElement = document.getElementById("declinedResponses");
    const latestElement = document.getElementById("latestResponse");
    const latestDateElement = document.getElementById("latestResponseDate");

    const tableBody = document.getElementById("responseTableBody");
    const messageList = document.getElementById("messageList");
    const activityList = document.getElementById("activityList");

    const responses = documents.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));

    responses.sort((a, b) => {
        const dateA = getResponseDate(a)?.getTime() || 0;
        const dateB = getResponseDate(b)?.getTime() || 0;
        return dateB - dateA;
    });

    const accepted = responses.filter(item => item.choice === "accepted").length;
    const declined = responses.filter(item => item.choice === "declined").length;

    totalElement.textContent = responses.length;
    acceptedElement.textContent = accepted;
    declinedElement.textContent = declined;

    const latest = responses[0];

    latestElement.textContent = latest
        ? latest.choice.toUpperCase()
        : "—";

    latestDateElement.textContent = latest
        ? formatDate(getResponseDate(latest))
        : "No response yet";

    // RESPONSE TABLE
    tableBody.replaceChildren();

    if (responses.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.className = "empty-state";
        cell.textContent = "♡ No responses received yet.";

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    responses.forEach(response => {
        const date = getResponseDate(response);

        const row = document.createElement("tr");

        const choiceCell = document.createElement("td");
        choiceCell.textContent = response.choice === "accepted"
            ? "YES — ACCEPTED"
            : "NO — DECLINED";

        const personCell = document.createElement("td");
        personCell.textContent = "Sara";

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(date);

        const timeCell = document.createElement("td");
        timeCell.textContent = formatTime(date);

        row.append(choiceCell, personCell, dateCell, timeCell);
        tableBody.appendChild(row);
    });

    // MESSAGE INBOX
    messageList.replaceChildren();

    if (responses.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-activity";
        empty.textContent = "No messages received yet.";
        messageList.appendChild(empty);
    }

    responses.forEach(response => {
        const date = getResponseDate(response);

        const card = document.createElement("div");
        card.className = "message-card";

        const badge = document.createElement("span");
        badge.className = "message-choice";
        badge.textContent = response.choice === "accepted"
            ? "YES — ACCEPTED"
            : "NO — DECLINED";

        const heading = document.createElement("h3");
        heading.textContent = "♡ Message from Sara";

        const message = document.createElement("p");
        message.textContent = response.message || "No additional message was written.";

        const meta = document.createElement("div");
        meta.className = "message-meta";
        meta.textContent = formatDate(date) + " • " + formatTime(date);

        card.append(badge, heading, message, meta);
        messageList.appendChild(card);
    });

    // ACTIVITY HISTORY
    activityList.replaceChildren();

    if (responses.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-activity";
        empty.textContent = "No activity recorded yet.";
        activityList.appendChild(empty);
    }

    responses.forEach(response => {
        const item = document.createElement("div");
        item.className = "activity-item";

        const text = document.createElement("p");
        text.textContent = "Sara submitted a " + response.choice + " response.";

        const time = document.createElement("small");
        time.textContent = formatDate(getResponseDate(response)) +
            " • " + formatTime(getResponseDate(response));

        item.append(text, time);
        activityList.appendChild(item);
    });
}

// ======================================
// MAIN PAGE SETUP
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("adminLoginForm");
    const loginMessage = document.getElementById("loginMessage");

    // ADMIN LOGIN
    if (loginForm) {

        onAuthStateChanged(auth, user => {
            if (user) {
                window.location.href = "dashboard.html";
            }
        });

        loginForm.addEventListener("submit", async event => {
            event.preventDefault();

            const email = document.getElementById("adminEmail").value.trim();
            const password = document.getElementById("adminPassword").value;

            loginMessage.textContent = "Signing in...";

            try {
                await signInWithEmailAndPassword(auth, email, password);
                window.location.href = "dashboard.html";
            } catch (error) {
                loginMessage.textContent = "Login failed. Check your email and password.";
                console.error(error);
            }
        });
    }

    // DASHBOARD DATE
    const dateElement = document.getElementById("currentDate");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    // PROTECT DASHBOARD AND LOAD FIREBASE RESPONSES
    if (window.location.pathname.endsWith("dashboard.html")) {

        onAuthStateChanged(auth, user => {

            if (!user) {
                window.location.href = "index.html";
                return;
            }

            if (user.email !== ADMIN_EMAIL) {
                alert("You are not authorized to access this dashboard.");
                signOut(auth);
                window.location.href = "index.html";
                return;
            }

            // REAL-TIME FIRESTORE CONNECTION
            onSnapshot(
                collection(db, "responses"),
                snapshot => {
                    displayResponses(snapshot.docs);
                },
                error => {
                    console.error("Firestore Error:", error);
                    document.getElementById("messageList").textContent =
                        "Unable to load messages. Check Firestore Rules.";
                }
            );

            // MANUAL REFRESH
            const refreshButton = document.getElementById("refreshResponses");

            if (refreshButton) {
                refreshButton.addEventListener("click", async () => {
                    refreshButton.textContent = "Loading...";

                    try {
                        const snapshot = await getDocs(collection(db, "responses"));
                        displayResponses(snapshot.docs);
                    } catch (error) {
                        console.error(error);
                        alert("Could not refresh responses.");
                    }

                    refreshButton.textContent = "↻ Refresh";
                });
            }
        });
    }

    // LOGOUT
    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", async () => {
            await signOut(auth);
            window.location.href = "index.html";
        });
    }

});
