const chat = document.getElementById("chat");
const input = document.getElementById("message");
const chatHistory = document.getElementById("history");
const sendButton = document.getElementById("sendButton");

const welcomeHTML = chat.innerHTML;

let chats = [];

try {
    const saved = JSON.parse(
        localStorage.getItem("sergelenDemoChats") || "[]"
    );

    chats = Array.isArray(saved) ? saved : [];

} catch {
    chats = [];
}

let currentChat = null;
let busy = false;
let controller = null;

// THEME

if (localStorage.getItem("sergelenDemoTheme") === "light") {
    document.body.classList.add("light");
}

function toggleTheme() {
    const light = document.body.classList.toggle("light");

    localStorage.setItem(
        "sergelenDemoTheme",
        light ? "light" : "dark"
    );
}

// SIDEBAR

function toggleSidebar(force) {
    const mobile = window.innerWidth <= 700;

    if (mobile) {
        if (typeof force === "boolean") {
            document.body.classList.toggle(
                "sidebar-open",
                force
            );
        } else {
            document.body.classList.toggle(
                "sidebar-open"
            );
        }

    } else {
        if (typeof force === "boolean") {
            document.body.classList.toggle(
                "sidebar-hidden",
                !force
            );
        } else {
            document.body.classList.toggle(
                "sidebar-hidden"
            );
        }
    }
}

// SCROLL

function scrollDown() {
    chat.scrollTop = chat.scrollHeight;
}

// COPY

async function copyText(text, button) {
    const original = button.textContent;

    try {
        await navigator.clipboard.writeText(text);

        button.textContent = "✓ Хуулсан";

    } catch {
        button.textContent = "Хуулахад алдаа гарлаа";
    }

    setTimeout(() => {
        button.textContent = original;
    }, 1500);
}

// MARKDOWN AND MATH

function renderContent(element, text) {
    element.classList.remove("plain");

    if (!window.marked || !window.DOMPurify) {
        element.textContent = text;
        element.classList.add("plain");
        return;
    }

    const protectedParts = [];

    function protect(value) {
        const index = protectedParts.length;

        protectedParts.push(value);

        return "SERGELENPLACEHOLDER" + index + "END";
    }

    // Protect code blocks and inline code

    let prepared = text.replace(
        /```[\s\S]*?```|`[^`\n]+`/g,
        value => protect(value)
    );

    // Protect mathematical expressions

    prepared = prepared.replace(
        /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|(?<!\$)\$[^$\n]+\$(?!\$)/g,
        value => protect(value)
    );

    // Restore code before Markdown conversion

    prepared = prepared.replace(
        /SERGELENPLACEHOLDER(\d+)END/g,
        (match, index) => {
            const value = protectedParts[Number(index)];

            return value.startsWith("`")
                ? value
                : match;
        }
    );

    let html = marked.parse(prepared, {
        gfm: true,
        breaks: true
    });

    // Restore math as escaped text

    html = html.replace(
        /SERGELENPLACEHOLDER(\d+)END/g,
        (match, index) => {
            const value = protectedParts[Number(index)];

            if (typeof value !== "string") {
                return match;
            }

            return value
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");
        }
    );

    element.innerHTML = DOMPurify.sanitize(html);

    // Mathematical formulas

    if (window.renderMathInElement) {
        try {
            renderMathInElement(element, {
                delimiters: [
                    {
                        left: "$$",
                        right: "$$",
                        display: true
                    },
                    {
                        left: "\\[",
                        right: "\\]",
                        display: true
                    },
                    {
                        left: "\\(",
                        right: "\\)",
                        display: false
                    },
                    {
                        left: "$",
                        right: "$",
                        display: false
                    }
                ],
                throwOnError: false,
                trust: false
            });

        } catch (error) {
            console.warn("Math:", error.message);
        }
    }

    // External links

    element.querySelectorAll("a").forEach(link => {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    });

    // Responsive tables

    element.querySelectorAll("table").forEach(table => {
        const wrapper = document.createElement("div");

        wrapper.className = "table-wrapper";

        table.parentNode.insertBefore(wrapper, table);

        wrapper.appendChild(table);
    });

    // Code highlighting and copy button

    element.querySelectorAll("pre").forEach(pre => {
        const code = pre.querySelector("code");

        if (!code) return;

        const rawCode = code.textContent;

        const languageClass = [...code.classList]
            .find(name => name.startsWith("language-"));

        const language = languageClass
            ? languageClass.replace("language-", "")
            : "Code";

        if (window.hljs) {
            try {
                hljs.highlightElement(code);
            } catch {
                // Plain code remains visible
            }
        }

        const wrapper = document.createElement("div");

        wrapper.className = "code-wrapper";

        const header = document.createElement("div");

        header.className = "code-header";

        const label = document.createElement("span");

        label.textContent = language;

        const copy = document.createElement("button");

        copy.textContent = "▢ Код хуулах";

        copy.onclick = () => {
            copyText(rawCode, copy);
        };

        header.appendChild(label);
        header.appendChild(copy);

        pre.parentNode.insertBefore(wrapper, pre);

        wrapper.appendChild(header);
        wrapper.appendChild(pre);
    });
}

// ADD MESSAGE

function addMessage(text, type, streaming = false) {
    const div = document.createElement("div");

    div.className = "message " + type;

    if (type === "user") {
        div.textContent = text;

    } else {
        const heading = document.createElement("div");

        heading.className = "bot-heading";

        const avatar = document.createElement("div");

        avatar.className = "bot-avatar";
        avatar.textContent = "S";

        const name = document.createElement("span");

        name.textContent = "Сэргэлэн AI";

        heading.appendChild(avatar);
        heading.appendChild(name);

        const content = document.createElement("div");

        content.className = "message-content";

        div.appendChild(heading);
        div.appendChild(content);

        if (streaming) {
            content.textContent = text;
            content.classList.add("streaming", "plain");

        } else {
            renderContent(content, text);
            addActions(div, text);
        }
    }

    chat.appendChild(div);

    scrollDown();

    return div;
}

// MESSAGE ACTIONS

function addActions(element, text) {
    element.querySelector(".message-actions")?.remove();

    const actions = document.createElement("div");

    actions.className = "message-actions";

    const copy = document.createElement("button");

    copy.className = "action-button";
    copy.textContent = "▢ Хуулах";

    copy.onclick = () => copyText(text, copy);

    actions.appendChild(copy);
    if (typeof addSpeechAction === "function") addSpeechAction(actions, text);

    element.appendChild(actions);
}

// SAVE CHAT

function saveChats() {
    try {
        localStorage.setItem(
            "sergelenDemoChats",
            JSON.stringify(chats)
        );

    } catch (error) {
        console.warn("Чат хадгалах алдаа:", error);
    }

    renderHistory();
}

// CHAT HISTORY

function renderHistory() {
    chatHistory.innerHTML = "";

    for (let index = chats.length - 1; index >= 0; index--) {
        const item = chats[index];

        const row = document.createElement("div");

        row.className = "history-item";

        if (index === currentChat) {
            row.classList.add("active");
        }

        const title = document.createElement("button");

        title.className = "history-name";
        title.textContent = item.title || "Шинэ чат";

        title.onclick = () => openChat(index);

        const remove = document.createElement("button");

        remove.className = "delete-chat";
        remove.textContent = "×";
        remove.title = "Чат устгах";

        remove.onclick = () => deleteChat(index);

        row.appendChild(title);
        row.appendChild(remove);

        chatHistory.appendChild(row);
    }
}

// OPEN CHAT

function openChat(index) {
    if (busy) return;

    if (!chats[index]) return;

    currentChat = index;

    chat.innerHTML = "";

    for (const item of chats[index].messages || []) {
        addMessage(item.text, item.type);
    }

    renderHistory();

    if (window.innerWidth <= 700) {
        toggleSidebar(false);
    }

    input.focus();
}

// DELETE CHAT

function deleteChat(index) {
    if (busy) return;

    if (!confirm("Энэ чатыг устгах уу?")) {
        return;
    }

    chats.splice(index, 1);

    if (currentChat === index) {
        currentChat = null;
        chat.innerHTML = welcomeHTML;

    } else if (
        currentChat !== null &&
        currentChat > index
    ) {
        currentChat--;
    }

    saveChats();
}

// NEW CHAT

function newChat() {
    if (busy) return;

    currentChat = null;

    chat.innerHTML = welcomeHTML;

    input.value = "";

    resizeInput();

    renderHistory();

    if (window.innerWidth <= 700) {
        toggleSidebar(false);
    }

    input.focus();
}

// SUGGESTIONS

function suggest(text) {
    if (busy) return;

    input.value = text;

    resizeInput();

    input.focus();
}

// AUTO RESIZE INPUT

function resizeInput() {
    input.style.height = "auto";

    input.style.height =
        Math.min(input.scrollHeight, 180) + "px";
}

input.addEventListener("input", resizeInput);

// SEND BUTTON

function setBusy(value) {
    busy = value;

    sendButton.textContent = value ? "■" : "↑";

    sendButton.title = value
        ? "Хариулт зогсоох"
        : "Илгээх";
}

function handleSend() {
    if (busy) {
        controller?.abort();
    } else {
        sendMessage();
    }
}

// SEND MESSAGE

async function sendMessage() {
    const message = input.value.trim();

    if (!message || busy) return;

    setBusy(true);

    controller = new AbortController();

    if (currentChat === null) {
        currentChat = chats.length;

        chats.push({
            title: message.slice(0, 45),
            messages: []
        });
    }

    const chatIndex = currentChat;

    document.getElementById("welcome")?.remove();

    addMessage(message, "user");

    chats[chatIndex].messages.push({
        text: message,
        type: "user"
    });

    input.value = "";

    resizeInput();

    saveChats();

    const loading = addMessage(
        "Бодож байна...",
        "bot",
        true
    );

    const content = loading.querySelector(
        ".message-content"
    );

    let reply = "";
    let finished = false;

    try {
        const response = await demoFetch("/chat", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            signal: controller.signal,

            body: JSON.stringify({
                stream: true,

                messages: chats[chatIndex]
                    .messages.map(item => ({
                        role: item.type === "user"
                            ? "user"
                            : "assistant",

                        content: item.text
                    }))
            })
        });

        if (!response.ok) {
            throw new Error(
                "HTTP " + response.status
            );
        }

        const contentType =
            response.headers.get("content-type") || "";

        if (contentType.includes("application/x-ndjson")) {
            const reader = response.body.getReader();

            const decoder = new TextDecoder();

            let buffer = "";

            function consume(line) {
                if (!line.trim()) return;

                const item = JSON.parse(line);

                if (typeof item.replace === "string") {
                    reply = item.replace;
                }

                if (typeof item.delta === "string") {
                    reply += item.delta;
                }

                if (item.done) {
                    finished = true;
                }

                content.textContent =
                    reply || "Бодож байна...";

                scrollDown();
            }

            while (true) {
                const { done, value } =
                    await reader.read();

                if (done) break;

                buffer += decoder.decode(value, {
                    stream: true
                });

                const lines = buffer.split("\n");

                buffer = lines.pop();

                for (const line of lines) {
                    consume(line);
                }
            }

            buffer += decoder.decode();

            if (buffer.trim()) {
                consume(buffer);
            }

            if (!finished) {
                throw new Error("Хариулт тасарлаа");
            }

        } else {
            const data = await response.json();

            reply = data.reply || "";
        }

        if (!reply.trim()) {
            throw new Error("Хариулт хоосон байна");
        }

        content.classList.remove("streaming");

        renderContent(content, reply);

        addActions(loading, reply);

        chats[chatIndex].messages.push({
            text: reply,
            type: "bot"
        });

        saveChats();

    } catch (error) {
        content.classList.remove("streaming");

        if (error.name === "AbortError") {
            if (reply.trim()) {
                renderContent(content, reply);

                addActions(loading, reply);

                chats[chatIndex].messages.push({
                    text: reply,
                    type: "bot"
                });

                saveChats();

            } else {
                content.textContent =
                    "Хариултыг зогсоолоо.";
            }

        } else {
            content.textContent =
                (reply ? reply + "\n\n" : "") +
                "Холболтын алдаа: " + error.message;

            console.error(error);
        }

    } finally {
        controller = null;

        setBusy(false);

        scrollDown();

        input.focus();
    }
}

// KEYBOARD

input.addEventListener("keydown", event => {
    if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !event.isComposing
    ) {
        event.preventDefault();

        if (!busy) {
            sendMessage();
        }
    }
});

// START

renderHistory();

resizeInput();

console.log("Sergelen AI 9.1.0 demo loaded");