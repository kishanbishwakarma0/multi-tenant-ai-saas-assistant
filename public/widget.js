(function () {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  function findScriptElement() {
    if (
      document.currentScript &&
      document.currentScript.getAttribute("data-org-id")
    ) {
      return document.currentScript;
    }

    const scripts = document.querySelectorAll("script[data-org-id]");
    return scripts.length > 0 ? scripts[scripts.length - 1] : null;
  }

  function sanitizeColor(color) {
    if (typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
      return color.trim();
    }
    return "#0f172a";
  }

  function initWidget() {
    if (document.getElementById("aba-widget-root")) {
      return;
    }

    const scriptEl = findScriptElement();
    if (!scriptEl) {
      return;
    }

    const orgId = (scriptEl.getAttribute("data-org-id") || "").trim();
    if (!orgId) {
      console.warn("[AI Business Assistant] Missing data-org-id attribute.");
      return;
    }

    let apiBase = window.location.origin;
    try {
      const src = scriptEl.getAttribute("src");
      if (src) {
        apiBase = new URL(src, window.location.href).origin;
      }
    } catch {
      apiBase = window.location.origin;
    }

    fetch(apiBase + "/api/widget/" + encodeURIComponent(orgId), {
      method: "GET",
      mode: "cors",
    })
      .then(function (res) {
        if (!res.ok) {
          throw new Error("Widget config request failed with " + res.status);
        }
        return res.json();
      })
      .then(function (config) {
        mountWidget({
          apiBase: apiBase,
          orgId: orgId,
          name: config.name || "AI Assistant",
          widgetColor: sanitizeColor(config.widgetColor),
          welcomeMessage:
            config.welcomeMessage || "Hello! How can I help you today?",
        });
      })
      .catch(function (err) {
        console.error("[AI Business Assistant] Failed to initialize:", err);
      });
  }

  function mountWidget(cfg) {
    if (document.getElementById("aba-widget-root")) {
      return;
    }

    const host = document.createElement("div");
    host.id = "aba-widget-root";
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      :host {
        all: initial;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      }
      * {
        box-sizing: border-box;
      }
      .aba-launcher {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 2147483647;
        width: 56px;
        height: 56px;
        border-radius: 9999px;
        border: none;
        background: ${cfg.widgetColor};
        color: #ffffff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.22);
        transition: transform 0.18s ease, box-shadow 0.18s ease;
      }
      .aba-launcher:hover {
        transform: translateY(-2px) scale(1.03);
        box-shadow: 0 14px 30px rgba(0, 0, 0, 0.28);
      }
      .aba-panel {
        position: fixed;
        bottom: 88px;
        right: 20px;
        z-index: 2147483647;
        width: min(380px, calc(100vw - 24px));
        height: min(540px, calc(100vh - 110px));
        background: #ffffff;
        border: 1px solid #e5e7eb;
        border-radius: 16px;
        box-shadow: 0 20px 45px rgba(15, 23, 42, 0.2);
        display: none;
        flex-direction: column;
        overflow: hidden;
        color: #0f172a;
      }
      .aba-panel.open {
        display: flex;
      }
      .aba-header {
        background: ${cfg.widgetColor};
        color: #ffffff;
        padding: 14px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .aba-title {
        font-size: 15px;
        font-weight: 600;
        line-height: 1.25;
        margin: 0;
      }
      .aba-subtitle {
        font-size: 12px;
        opacity: 0.88;
        margin: 2px 0 0;
      }
      .aba-close {
        background: rgba(255, 255, 255, 0.16);
        border: none;
        color: #ffffff;
        width: 28px;
        height: 28px;
        border-radius: 9999px;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .aba-close:hover {
        background: rgba(255, 255, 255, 0.26);
      }
      .aba-messages {
        flex: 1;
        padding: 14px;
        overflow-y: auto;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .aba-bubble {
        max-width: 84%;
        padding: 10px 13px;
        border-radius: 14px;
        font-size: 13.5px;
        line-height: 1.45;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .aba-bubble.assistant {
        align-self: flex-start;
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-bottom-left-radius: 4px;
      }
      .aba-bubble.user {
        align-self: flex-end;
        background: ${cfg.widgetColor};
        color: #ffffff;
        border-bottom-right-radius: 4px;
      }
      .aba-form {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-top: 1px solid #e5e7eb;
        background: #ffffff;
      }
      .aba-input {
        flex: 1;
        height: 38px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 0 12px;
        font-size: 13.5px;
        color: #0f172a;
        background: #ffffff;
        outline: none;
      }
      .aba-input:focus {
        border-color: ${cfg.widgetColor};
      }
      .aba-send {
        height: 38px;
        padding: 0 14px;
        border: none;
        border-radius: 10px;
        background: ${cfg.widgetColor};
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .aba-send:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
    `;
    shadow.appendChild(style);

    const panel = document.createElement("section");
    panel.className = "aba-panel";
    panel.setAttribute("aria-label", cfg.name + " chat widget");

    const header = document.createElement("header");
    header.className = "aba-header";

    const headerText = document.createElement("div");
    const title = document.createElement("p");
    title.className = "aba-title";
    title.textContent = cfg.name;
    const subtitle = document.createElement("p");
    subtitle.className = "aba-subtitle";
    subtitle.textContent = "AI Assistant • Online";
    headerText.appendChild(title);
    headerText.appendChild(subtitle);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "aba-close";
    closeBtn.setAttribute("aria-label", "Close chat");
    closeBtn.textContent = "×";

    header.appendChild(headerText);
    header.appendChild(closeBtn);

    const messagesEl = document.createElement("div");
    messagesEl.className = "aba-messages";

    const form = document.createElement("form");
    form.className = "aba-form";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "aba-input";
    input.placeholder = "Ask a question or book...";
    input.setAttribute("aria-label", "Message");

    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "aba-send";
    sendBtn.textContent = "Send";

    form.appendChild(input);
    form.appendChild(sendBtn);

    panel.appendChild(header);
    panel.appendChild(messagesEl);
    panel.appendChild(form);

    const launcher = document.createElement("button");
    launcher.type = "button";
    launcher.className = "aba-launcher";
    launcher.setAttribute("aria-label", "Open chat with " + cfg.name);
    launcher.innerHTML =
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';

    shadow.appendChild(panel);
    shadow.appendChild(launcher);

    const conversationHistory = [];
    let isOpen = false;
    let isSending = false;

    function appendBubble(role, text) {
      const bubble = document.createElement("div");
      bubble.className = "aba-bubble " + role;
      bubble.textContent = text;
      messagesEl.appendChild(bubble);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return bubble;
    }

    appendBubble("assistant", cfg.welcomeMessage);

    function togglePanel(forceOpen) {
      isOpen = typeof forceOpen === "boolean" ? forceOpen : !isOpen;
      if (isOpen) {
        panel.classList.add("open");
        input.focus();
      } else {
        panel.classList.remove("open");
      }
    }

    launcher.addEventListener("click", function () {
      togglePanel();
    });
    closeBtn.addEventListener("click", function () {
      togglePanel(false);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (isSending) {
        return;
      }

      const text = input.value.trim();
      if (!text) {
        return;
      }

      input.value = "";
      appendBubble("user", text);
      conversationHistory.push({ role: "user", content: text });

      isSending = true;
      sendBtn.disabled = true;
      const typingBubble = appendBubble("assistant", "Thinking...");

      fetch(cfg.apiBase + "/api/chat", {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: cfg.orgId,
          messages: conversationHistory,
        }),
      })
        .then(function (res) {
          return res.json().then(function (data) {
            if (!res.ok) {
              throw new Error(data.error || "Request failed");
            }
            return data;
          });
        })
        .then(function (data) {
          const reply =
            data.reply || "Sorry, I could not generate a response right now.";
          typingBubble.textContent = reply;
          conversationHistory.push({ role: "assistant", content: reply });
        })
        .catch(function () {
          typingBubble.textContent =
            "Unable to reach the assistant right now. Please try again.";
        })
        .finally(function () {
          isSending = false;
          sendBtn.disabled = false;
          messagesEl.scrollTop = messagesEl.scrollHeight;
        });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWidget);
  } else {
    initWidget();
  }
})();
