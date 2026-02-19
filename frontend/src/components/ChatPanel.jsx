import React, { useRef, useState, useEffect } from "react";
import axios from "axios";

const API_BASE = "http://localhost:8000";

export default function ChatPanel({
  sessionId,
  onUpdateDocument,
  onFirstUserMessage,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);

  // 🔒 ensures preview is rebuilt ONLY once per session load
  const previewHydratedRef = useRef(false);

  const scrollToBottom = () =>
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });

  /* ================= LOAD CHAT HISTORY ================= */
  useEffect(() => {
    const loadExistingMessages = async () => {
      if (!sessionId) {
        setMessages([
          {
            role: "ai",
            text: "Upload files or images and tell me what you want to generate.",
          },
        ]);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const res = await axios.get(`${API_BASE}/chat/${sessionId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const history = res.data || [];

        /* ✅ CHAT: ONLY USER MESSAGES */
        const userMessages = history
          .filter((m) => m.role === "user")
          .map((m) => ({
            role: "user",
            text: m.content,
          }));

        setMessages(
          userMessages.length > 0
            ? userMessages
            : [
                {
                  role: "ai",
                  text: "Upload files or images and tell me what you want to generate.",
                },
              ]
        );

        /* ✅ PREVIEW: REBUILD FROM ASSISTANT (ONCE) */
        if (!previewHydratedRef.current) {
          const rebuiltSections = [];

          history
            .filter((m) => m.role === "assistant")
            .forEach((msg) => {
              const regex = /\*\*(.*?)\*\*\n([\s\S]*?)(?=\n\*\*|$)/g;
              let match;

              while ((match = regex.exec(msg.content)) !== null) {
                rebuiltSections.push({
                  section: match[1].trim(),
                  content: match[2].trim(),
                });
              }
            });

          if (rebuiltSections.length > 0) {
            onUpdateDocument(rebuiltSections); // 🔁 replace preview
            previewHydratedRef.current = true;
          }
        }

        scrollToBottom();
      } catch {
        setMessages([
          {
            role: "ai",
            text: "Upload files or images and tell me what you want to generate.",
          },
        ]);
      }
    };

    previewHydratedRef.current = false; // reset when session changes
    loadExistingMessages();
  }, [sessionId]); // ⚠️ ONLY sessionId

  const handleAttachClick = () => fileInputRef.current?.click();

  /* ================= FILE UPLOAD ================= */
  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));

    setMessages((p) => [...p, { role: "ai", text: "⬆ Uploading files..." }]);

    try {
      await axios.post(`${API_BASE}/upload_files`, formData);
      setMessages((p) => [
        ...p,
        { role: "ai", text: "✅ Files uploaded. Tell me what to generate." },
      ]);
    } catch {
      setMessages((p) => [...p, { role: "ai", text: "❌ Upload failed." }]);
    } finally {
      e.target.value = "";
      scrollToBottom();
    }
  };

  /* ================= SEND PROMPT ================= */
  const sendPrompt = async () => {
    if (!input.trim() || loading) return;

    const prompt = input.trim();
    setInput("");

    const isFirstUserMsg = !messages.some((m) => m.role === "user");
    if (isFirstUserMsg && onFirstUserMessage) {
      onFirstUserMessage(sessionId, prompt);
    }

    setMessages((p) => [...p, { role: "user", text: prompt }]);
    scrollToBottom();

    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      const res = await axios.post(
        `${API_BASE}/chat/send`,
        {
          chat_id: sessionId,
          message: prompt,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const rawText = res.data.response || "";

      /* ===== PARSE SECTIONS ===== */
      const newSections = [];
      const regex = /\*\*(.*?)\*\*\n([\s\S]*?)(?=\n\*\*|$)/g;
      let match;

      while ((match = regex.exec(rawText)) !== null) {
        newSections.push({
          section: match[1].trim(),
          content: match[2].trim(),
        });
      }

      if (newSections.length === 0) {
        newSections.push({
          section: "Generated Content",
          content: rawText.trim(),
        });
      }

      /* ===== 🔁 REPLACE OR APPEND ===== */
      onUpdateDocument((prev) => {
        const existing = Array.isArray(prev) ? [...prev] : [];

        newSections.forEach((newSec) => {
          const index = existing.findIndex(
            (sec) =>
              sec.section.trim().toLowerCase() ===
              newSec.section.trim().toLowerCase()
          );

          if (index !== -1) {
            existing[index] = newSec;
          } else {
            existing.push(newSec);
          }
        });

        return existing;
      });

      setMessages((p) => [
        ...p,
        { role: "ai", text: "✅ Document updated. Check preview." },
      ]);
    } catch (error) {
      setMessages((p) => [
        ...p,
        {
          role: "ai",
          text:
            "❌ Error: " +
            (error.response?.data?.detail || error.message),
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  return (
    <div className="card chat-card">
      <h3 className="chat-title">Template Assistant</h3>

      <div className="chat-body">
        {messages.map((m, i) => (
          <div key={i} className={`chat-msg ${m.role}`}>
            {m.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row">
        <button className="chat-attach-btn" onClick={handleAttachClick}>
          📎
        </button>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={handleFilesSelected}
        />

        <textarea
          className="chat-input"
          placeholder="Tell me what to add..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) =>
            e.key === "Enter" && !e.shiftKey && sendPrompt()
          }
          rows={1}
          disabled={!sessionId}
        />

        <button
          className="chat-send-btn"
          onClick={sendPrompt}
          disabled={loading || !sessionId || !input.trim()}
        >
          {loading ? "..." : "➤"}
        </button>
      </div>
    </div>
  );
}
