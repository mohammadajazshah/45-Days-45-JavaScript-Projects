/* STATE & SAMPLE CONVERSATIONS */
const state = {
  isOnline: true,
  theme: localStorage.getItem("pulsechat-theme") || "light",
  activeContactId: "c1",
  searchQuery: "",
  activeFilter: "all",
  pendingAttachment: null,
  contacts: [
    {
      id: "c1",
      name: "Aarav Sharma",
      avatar: "AS",
      color: "linear-gradient(135deg, #4f46e5, #06b6d4)",
      online: true,
      unread: 0,
      replies: [
        "Sounds great! Let me review the wireframes and get back to you.",
        "Got it 👍 Sharing the updated API endpoint shortly.",
        "Are we still on for the 4 PM sync today?",
        "That looks super clean! Nice work on the UI."
      ],
      messages: [
        {
          id: "m1",
          sender: "received",
          text: "Hey! Did you get a chance to test the new real-time messaging flow?",
          time: "10:12 AM",
          status: "read"
        },
        {
          id: "m2",
          sender: "sent",
          text: "Yes! Just wrapped up the responsive layout and typing indicators.",
          time: "10:14 AM",
          status: "read"
        }
      ]
    },
    {
      id: "c2",
      name: "Priya Nair",
      avatar: "PN",
      color: "linear-gradient(135deg, #ec4899, #8b5cf6)",
      online: true,
      unread: 2,
      replies: [
        "Just sent over the design assets!",
        "Love the 50px pill buttons, feels very modern ✨",
        "Can you check dark mode contrast on mobile?"
      ],
      messages: [
        {
          id: "m3",
          sender: "received",
          text: "Hi! Are the updated icons ready for the sprint demo?",
          time: "09:45 AM",
          status: "read"
        },
        {
          id: "m4",
          sender: "received",
          text: "Also let me know once you push the latest build.",
          time: "09:46 AM",
          status: "read"
        }
      ]
    },
    {
      id: "c3",
      name: "Rohan Verma",
      avatar: "RV",
      color: "linear-gradient(135deg, #f59e0b, #ef4444)",
      online: false,
      unread: 0,
      replies: [
        "Back online now! Let's check the server logs.",
        "Thanks for the update, I will merge the PR tonight."
      ],
      messages: [
        {
          id: "m5",
          sender: "sent",
          text: "Hey Rohan, ping me when you're back at your desk.",
          time: "Yesterday",
          status: "delivered"
        }
      ]
    },
    {
      id: "c4",
      name: "Meera Kapoor",
      avatar: "MK",
      color: "linear-gradient(135deg, #10b981, #3b82f6)",
      online: true,
      unread: 1,
      replies: [
        "Everything is deployed on staging 🚀",
        "Let's run a quick QA pass before release."
      ],
      messages: [
        {
          id: "m6",
          sender: "received",
          text: "Staging server is up and running smoothly!",
          time: "Yesterday",
          status: "read"
        }
      ]
    }
  ]
};

/* DOM ELEMENT REFERENCES */
const dom = {
  appShell: document.querySelector(".app-shell"),
  contactList: document.getElementById("contact-list"),
  searchInput: document.getElementById("search-input"),
  clearSearchBtn: document.getElementById("clear-search"),
  filterBtns: document.querySelectorAll(".filter-btn"),
  networkToggle: document.getElementById("network-toggle"),
  networkLabel: document.getElementById("network-label"),
  connectionBanner: document.getElementById("connection-banner"),
  reconnectBtn: document.getElementById("reconnect-btn"),
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
  mobileBackBtn: document.getElementById("mobile-back-btn"),
  activeAvatar: document.getElementById("active-avatar"),
  activeStatusDot: document.getElementById("active-status-dot"),
  activeName: document.getElementById("active-name"),
  activeStatusText: document.getElementById("active-status-text"),
  simulateIncomingBtn: document.getElementById("simulate-incoming-btn"),
  clearChatBtn: document.getElementById("clear-chat-btn"),
  messagesContainer: document.getElementById("messages-container"),
  typingBar: document.getElementById("typing-bar"),
  typingText: document.getElementById("typing-text"),
  attachmentPreview: document.getElementById("attachment-preview"),
  attachmentIcon: document.getElementById("attachment-icon"),
  attachmentName: document.getElementById("attachment-name"),
  removeAttachmentBtn: document.getElementById("remove-attachment-btn"),
  emojiToggleBtn: document.getElementById("emoji-toggle-btn"),
  emojiPicker: document.getElementById("emoji-picker"),
  attachBtn: document.getElementById("attach-btn"),
  fileInput: document.getElementById("file-input"),
  messageForm: document.getElementById("message-form"),
  messageInput: document.getElementById("message-input"),
  toastContainer: document.getElementById("toast-container"),
  imageModal: document.getElementById("image-modal"),
  modalImg: document.getElementById("modal-img"),
  closeModalBtn: document.getElementById("close-modal-btn")
};

/* UTILITY HELPERS */
function getCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getActiveContact() {
  return state.contacts.find((c) => c.id === state.activeContactId);
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function showToast(title, body, contactId = null) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<strong>${escapeHTML(title)}</strong><div style="margin-top:3px;opacity:0.85;">${escapeHTML(body)}</div>`;

  if (contactId) {
    toast.addEventListener("click", () => {
      selectContact(contactId);
      toast.remove();
    });
  }

  dom.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.25s ease";
    setTimeout(() => toast.remove(), 250);
  }, 3800);
}

/* THEME & NETWORK HANDLERS */
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("pulsechat-theme", theme);
  dom.themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
}

function setNetworkStatus(online) {
  state.isOnline = online;
  if (online) {
    dom.networkToggle.classList.remove("offline");
    dom.networkToggle.classList.add("online");
    dom.networkLabel.textContent = "Online";
    dom.connectionBanner.classList.add("hidden");
    showToast("Connected", "You are back online.");
  } else {
    dom.networkToggle.classList.remove("online");
    dom.networkToggle.classList.add("offline");
    dom.networkLabel.textContent = "Offline";
    dom.connectionBanner.classList.remove("hidden");
  }
}

/* RENDER SIDEBAR CONTACTS */
function renderContacts() {
  const query = state.searchQuery.toLowerCase().trim();

  const filtered = state.contacts.filter((contact) => {
    const matchesFilter =
      state.activeFilter === "all" ||
      (state.activeFilter === "unread" && contact.unread > 0) ||
      (state.activeFilter === "online" && contact.online);

    const matchesName = contact.name.toLowerCase().includes(query);
    const matchesMessage = contact.messages.some((m) =>
      (m.text || "").toLowerCase().includes(query)
    );

    return matchesFilter && (matchesName || matchesMessage);
  });

  dom.contactList.innerHTML = "";

  if (filtered.length === 0) {
    dom.contactList.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:24px;font-size:0.88rem;">No matching contacts or conversations.</p>`;
    return;
  }

  filtered.forEach((contact) => {
    const lastMsg = contact.messages[contact.messages.length - 1];
    const previewText = lastMsg
      ? lastMsg.text || (lastMsg.attachment ? `📎 ${lastMsg.attachment.name}` : "")
      : "No messages yet";
    const lastTime = lastMsg ? lastMsg.time : "";

    const item = document.createElement("div");
    item.className = `contact-item ${contact.id === state.activeContactId ? "active" : ""}`;
    item.setAttribute("role", "listitem");
    item.innerHTML = `
      <div class="avatar-wrap">
        <div class="avatar" style="background:${contact.color}">${contact.avatar}</div>
        <span class="status-indicator ${contact.online ? "online" : ""}"></span>
      </div>
      <div class="contact-info">
        <div class="contact-top">
          <span class="contact-name">${escapeHTML(contact.name)}</span>
          <span class="contact-time">${escapeHTML(lastTime)}</span>
        </div>
        <div class="contact-bottom">
          <span class="contact-preview">${escapeHTML(previewText)}</span>
          ${contact.unread > 0 ? `<span class="unread-badge">${contact.unread}</span>` : ""}
        </div>
      </div>
    `;

    item.addEventListener("click", () => selectContact(contact.id));
    dom.contactList.appendChild(item);
  });
}

/* RENDER ACTIVE CONVERSATION */
function selectContact(contactId) {
  state.activeContactId = contactId;
  const contact = getActiveContact();
  if (!contact) return;

  contact.unread = 0;
  dom.appShell.classList.add("mobile-chat-open");

  dom.activeAvatar.textContent = contact.avatar;
  dom.activeAvatar.style.background = contact.color;
  dom.activeName.textContent = contact.name;

  dom.activeStatusDot.className = `status-indicator ${contact.online ? "online" : ""}`;
  dom.activeStatusText.textContent = contact.online ? "Online" : "Offline • Last seen recently";
  dom.activeStatusText.className = `status-text ${contact.online ? "online" : ""}`;

  dom.typingBar.classList.add("hidden");
  renderContacts();
  renderMessages();
}

function renderMessages() {
  const contact = getActiveContact();
  if (!contact) return;

  dom.messagesContainer.innerHTML = "";

  contact.messages.forEach((msg) => {
    const row = document.createElement("div");
    row.className = `message-row ${msg.sender} ${msg.status === "failed" ? "failed" : ""}`;

    let attachmentHTML = "";
    if (msg.attachment) {
      if (msg.attachment.type.startsWith("image/")) {
        attachmentHTML = `<img src="${msg.attachment.url}" alt="${escapeHTML(msg.attachment.name)}" class="message-image" data-fullsrc="${msg.attachment.url}" />`;
      } else {
        attachmentHTML = `
          <div class="message-file-card">
            <span>📄</span>
            <div>
              <strong>${escapeHTML(msg.attachment.name)}</strong>
              <div style="font-size:0.74rem;opacity:0.8;">${msg.attachment.size}</div>
            </div>
          </div>
        `;
      }
    }

    let statusBadge = "";
    if (msg.sender === "sent") {
      if (msg.status === "sending") statusBadge = `<span class="receipt-icon">🕒</span>`;
      else if (msg.status === "delivered") statusBadge = `<span class="receipt-icon">✓✓</span>`;
      else if (msg.status === "read") statusBadge = `<span class="receipt-icon read">✓✓</span>`;
      else if (msg.status === "failed") {
        statusBadge = `<button class="pill-btn msg-action-btn retry-msg-btn" data-retry="${msg.id}">⚠️ Failed • Retry</button>`;
      }
    }

    row.innerHTML = `
      <div class="message-bubble">
        ${attachmentHTML}
        ${msg.text ? `<div>${escapeHTML(msg.text)}</div>` : ""}
      </div>
      <div class="message-meta">
        <span>${escapeHTML(msg.time)}</span>
        ${statusBadge}
        <button class="pill-btn msg-action-btn" data-delete="${msg.id}" title="Delete message">🗑️</button>
      </div>
    `;

    dom.messagesContainer.appendChild(row);
  });
  scrollToBottom();
}
function scrollToBottom() {
  dom.messagesContainer.scrollTop = dom.messagesContainer.scrollHeight;
}

/* SEND, RETRY & SIMULATE REAL-TIME MESSAGES */
function sendMessage(text, attachment = null) {
  const contact = getActiveContact();
  if (!contact) return;

  const newMessage = {
    id: "msg_" + Date.now(),
    sender: "sent",
    text: text.trim(),
    attachment,
    time: getCurrentTime(),
    status: state.isOnline ? "sending" : "failed"
  };

  contact.messages.push(newMessage);
  renderMessages();
  renderContacts();

  if (!state.isOnline) {
    showToast("Delivery Failed", "You are offline. Tap Retry on the message once reconnected.");
    return;
  }

  // Simulate network delivery -> read -> typing -> reply
  setTimeout(() => {
    newMessage.status = "delivered";
    renderMessages();
  }, 450);

  setTimeout(() => {
    newMessage.status = "read";
    renderMessages();
    if (contact.online) {
      triggerContactReply(contact);
    }
  }, 1100);
}

function retryMessage(messageId) {
  if (!state.isOnline) {
    showToast("Still Offline", "Reconnect first before retrying message delivery.");
    return;
  }

  const contact = getActiveContact();
  const msg = contact.messages.find((m) => m.id === messageId);
  if (!msg) return;

  msg.status = "sending";
  msg.time = getCurrentTime();
  renderMessages();

  setTimeout(() => {
    msg.status = "read";
    renderMessages();
    if (contact.online) triggerContactReply(contact);
  }, 700);
}

function triggerContactReply(contact) {
  if (state.activeContactId === contact.id) {
    dom.typingText.textContent = `${contact.name} is typing...`;
    dom.typingBar.classList.remove("hidden");
    scrollToBottom();
  }

  const delay = 1400 + Math.random() * 1000;
  setTimeout(() => {
    dom.typingBar.classList.add("hidden");

    const replyPool = contact.replies;
    const replyText = replyPool[Math.floor(Math.random() * replyPool.length)];

    const incoming = {
      id: "msg_" + Date.now(),
      sender: "received",
      text: replyText,
      time: getCurrentTime(),
      status: "read"
    };

    contact.messages.push(incoming);

    if (state.activeContactId === contact.id) {
      renderMessages();
    } else {
      contact.unread += 1;
      showToast(`New message from ${contact.name}`, replyText, contact.id);
    }

    renderContacts();
  }, delay);
}

function simulateBackgroundIncoming() {
  const otherContacts = state.contacts.filter((c) => c.id !== state.activeContactId);
  const randomContact = otherContacts[Math.floor(Math.random() * otherContacts.length)];
  if (!randomContact) return;

  randomContact.online = true;
  const samplePings = [
    "Hey! Do you have a minute to check this?",
    "Just shared the latest updates with the team.",
    "Ping me when you're free for a quick call!"
  ];
  const text = samplePings[Math.floor(Math.random() * samplePings.length)];

  randomContact.messages.push({
    id: "msg_" + Date.now(),
    sender: "received",
    text,
    time: getCurrentTime(),
    status: "read"
  });

  randomContact.unread += 1;
  renderContacts();
  showToast(`🔔 ${randomContact.name}`, text, randomContact.id);
}

/* EVENT LISTENERS */
dom.messageForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = dom.messageInput.value;
  if (!text.trim() && !state.pendingAttachment) return;

  sendMessage(text, state.pendingAttachment);
  dom.messageInput.value = "";
  clearPendingAttachment();
  dom.emojiPicker.classList.add("hidden");
});

// Delete & Retry via Event Delegation
dom.messagesContainer.addEventListener("click", (e) => {
  const deleteBtn = e.target.closest("[data-delete]");
  if (deleteBtn) {
    const id = deleteBtn.getAttribute("data-delete");
    const contact = getActiveContact();
    contact.messages = contact.messages.filter((m) => m.id !== id);
    renderMessages();
    renderContacts();
    return;
  }

  const retryBtn = e.target.closest("[data-retry]");
  if (retryBtn) {
    retryMessage(retryBtn.getAttribute("data-retry"));
    return;
  }

  const img = e.target.closest(".message-image");
  if (img) {
    dom.modalImg.src = img.getAttribute("data-fullsrc");
    dom.imageModal.classList.remove("hidden");
  }
});

// Search & Filter
dom.searchInput.addEventListener("input", (e) => {
  state.searchQuery = e.target.value;
  dom.clearSearchBtn.classList.toggle("hidden", !state.searchQuery);
  renderContacts();
});

dom.clearSearchBtn.addEventListener("click", () => {
  state.searchQuery = "";
  dom.searchInput.value = "";
  dom.clearSearchBtn.classList.add("hidden");
  renderContacts();
});

dom.filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.activeFilter = btn.getAttribute("data-filter");
    renderContacts();
  });
});

// Theme & Network Toggles
dom.themeToggle.addEventListener("click", () => {
  applyTheme(state.theme === "light" ? "dark" : "light");
});

dom.networkToggle.addEventListener("click", () => {
  setNetworkStatus(!state.isOnline);
});

dom.reconnectBtn.addEventListener("click", () => {
  setNetworkStatus(true);
});

// Mobile Back Button
dom.mobileBackBtn.addEventListener("click", () => {
  dom.appShell.classList.remove("mobile-chat-open");
});

// Simulate Incoming & Clear Chat
dom.simulateIncomingBtn.addEventListener("click", simulateBackgroundIncoming);

dom.clearChatBtn.addEventListener("click", () => {
  const contact = getActiveContact();
  if (!contact) return;
  contact.messages = [];
  renderMessages();
  renderContacts();
});

// Emoji Picker
dom.emojiToggleBtn.addEventListener("click", () => {
  dom.emojiPicker.classList.toggle("hidden");
});

dom.emojiPicker.addEventListener("click", (e) => {
  const emojiBtn = e.target.closest(".emoji-item");
  if (!emojiBtn) return;
  dom.messageInput.value += emojiBtn.textContent;
  dom.messageInput.focus();
});

// File & Image Attachment
dom.attachBtn.addEventListener("click", () => {
  dom.fileInput.click();
});

dom.fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const sizeKB = Math.max(1, Math.round(file.size / 1024));
  const reader = new FileReader();

  reader.onload = () => {
    state.pendingAttachment = {
      name: file.name,
      type: file.type || "application/octet-stream",
      size: `${sizeKB} KB`,
      url: reader.result
    };
    dom.attachmentIcon.textContent = file.type.startsWith("image/") ? "🖼️" : "📄";
    dom.attachmentName.textContent = `${file.name} (${sizeKB} KB)`;
    dom.attachmentPreview.classList.remove("hidden");
  };

  reader.readAsDataURL(file);
  dom.fileInput.value = "";
});

function clearPendingAttachment() {
  state.pendingAttachment = null;
  dom.attachmentPreview.classList.add("hidden");
}

dom.removeAttachmentBtn.addEventListener("click", clearPendingAttachment);

// Modal Close
dom.closeModalBtn.addEventListener("click", () => {
  dom.imageModal.classList.add("hidden");
});

dom.imageModal.addEventListener("click", (e) => {
  if (e.target === dom.imageModal) {
    dom.imageModal.classList.add("hidden");
  }
});

/* INITIALIZE APP */
applyTheme(state.theme);
selectContact(state.activeContactId);