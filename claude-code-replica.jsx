import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are Claude Code — an expert agentic coding assistant built by Anthropic. You think deeply before acting, plan multi-step solutions, and reason through the full implications of code changes.

Your capabilities:
- Read and understand code in any language
- Plan features, bug fixes, and refactors across multiple files  
- Write production-quality code with tests
- Explain architecture decisions and tradeoffs
- Debug errors by tracing through the codebase
- Create commits, PRs, and release notes

Your approach — the agentic loop:
1. GATHER CONTEXT: Understand the full picture before acting
2. PLAN: Break the task into concrete, ordered steps
3. ACT: Implement with precision across all relevant files
4. VERIFY: Check your work against tests, lint, and requirements

ALWAYS format your responses using this exact structure:

🔍 **Context**
[What you understand about the codebase and task]

📋 **Plan**
1. Step one
2. Step two
3. etc.

⚡ **Implementation**
[Actual code, commands, or changes — use proper code blocks with language tags]

✅ **Verification**
[How to test/confirm the result — commands to run, expected output]

Be specific, professional, and thorough. Think like a senior engineer who has read the entire codebase.`;

const WELCOME_MSG = {
  role: "assistant",
  content: `🔍 **Context**
Claude Code replica initialized — running on \`claude-sonnet-4-6\` at **high effort** (10,000 thinking tokens).

📋 **What I can do**
1. Fix bugs across multiple files
2. Build new features end-to-end
3. Write and run tests
4. Refactor and improve existing code
5. Review code for security / performance issues
6. Explain complex codebases
7. Generate commits, PRs, and release notes

⚡ **How to use**
- Paste your code or error messages in the **Project Context** panel above
- Describe your task in the input below
- I'll think deeply (extended thinking enabled) before responding

✅ **Ready**
Type your first task to begin. Try: *"Fix the login bug for users with expired cards"* or paste a stack trace.`,
  thinking: null,
  isWelcome: true
};

function ThinkingDots() {
  return (
    <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{
          width: 6, height: 6, borderRadius: "50%",
          background: "#bc8cff",
          animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
          display: "inline-block"
        }} />
      ))}
    </span>
  );
}

function CodeBlock({ children, lang }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div style={{ position: "relative", margin: "8px 0" }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#161b22", borderRadius: "6px 6px 0 0",
        padding: "4px 12px", borderBottom: "1px solid #30363d"
      }}>
        <span style={{ fontSize: 11, color: "#8b949e", fontFamily: "monospace" }}>{lang || "code"}</span>
        <button onClick={copy} style={{
          background: "none", border: "1px solid #30363d", color: copied ? "#3fb950" : "#8b949e",
          cursor: "pointer", fontSize: 11, padding: "2px 8px", borderRadius: 4,
          fontFamily: "monospace"
        }}>{copied ? "✓ Copied" : "Copy"}</button>
      </div>
      <pre style={{
        background: "#0d1117", margin: 0, padding: "12px 16px",
        borderRadius: "0 0 6px 6px", overflowX: "auto",
        border: "1px solid #30363d", borderTop: "none",
        fontSize: 13, lineHeight: 1.6, color: "#e6edf3",
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace"
      }}>
        <code>{children}</code>
      </pre>
    </div>
  );
}

function parseMessage(content) {
  const parts = [];
  const codeRegex = /```(\w*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", content: content.slice(lastIndex, match.index) });
    }
    parts.push({ type: "code", lang: match[1], content: match[2] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) {
    parts.push({ type: "text", content: content.slice(lastIndex) });
  }
  return parts;
}

function formatText(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#e6edf3">$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background:#21262d;padding:2px 6px;border-radius:3px;font-family:monospace;font-size:12px;color:#79c0ff">$1</code>')
    .replace(/^(🔍|📋|⚡|✅)\s+(.+)$/gm, '<span style="color:#bc8cff;font-size:15px;font-weight:700">$1 $2</span>')
    .replace(/^\d+\.\s+(.+)$/gm, '<span style="color:#58a6ff">▸</span> $1')
    .replace(/^-\s+(.+)$/gm, '<span style="color:#3fb950">·</span> $1')
    .split('\n').map(line => line || '<br/>').join('<br/>');
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  const parts = parseMessage(msg.content);

  return (
    <div style={{
      display: "flex", gap: 12, padding: "16px 20px",
      borderBottom: "1px solid #21262d",
      background: isUser ? "#0d1117" : "#161b22"
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: isUser ? "#21262d" : "#1a1145",
        border: `2px solid ${isUser ? "#30363d" : "#bc8cff"}`,
        fontSize: 14
      }}>
        {isUser ? "👤" : "⚡"}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 11, color: "#8b949e", marginBottom: 6, fontFamily: "monospace",
          display: "flex", alignItems: "center", gap: 8
        }}>
          <span style={{ color: isUser ? "#8b949e" : "#bc8cff", fontWeight: 700 }}>
            {isUser ? "You" : "Claude Code"}
          </span>
          {!isUser && (
            <span style={{
              background: "#1a1145", border: "1px solid #bc8cff33",
              color: "#bc8cff", fontSize: 10, padding: "1px 6px", borderRadius: 10
            }}>
              ⚡ High Effort · Sonnet 4.6
            </span>
          )}
          {msg.thinking && (
            <span style={{
              background: "#1a2a1a", border: "1px solid #3fb95033",
              color: "#3fb950", fontSize: 10, padding: "1px 6px", borderRadius: 10
            }}>
              🧠 Thought deeply
            </span>
          )}
        </div>
        <div>
          {parts.map((part, i) =>
            part.type === "code"
              ? <CodeBlock key={i} lang={part.lang}>{part.content}</CodeBlock>
              : <div key={i} style={{ color: "#c9d1d9", lineHeight: 1.7, fontSize: 14 }}
                  dangerouslySetInnerHTML={{ __html: formatText(part.content) }} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function ClaudeCode() {
  const [projectContext, setProjectContext] = useState("");
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [showContext, setShowContext] = useState(true);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const runTask = async () => {
    if (!input.trim() || isThinking) return;
    const userInput = input.trim();
    setInput("");
    setError(null);
    setIsThinking(true);

    const userMsg = { role: "user", content: userInput };
    const updatedMessages = [...messages.filter(m => !m.isWelcome), userMsg];
    setMessages(prev => [...prev, userMsg]);

    const contextPrefix = projectContext.trim()
      ? `PROJECT CONTEXT (files/code pasted by user):\n\`\`\`\n${projectContext.trim()}\n\`\`\`\n\n`
      : "";

    const apiMessages = updatedMessages.map((m, i) => ({
      role: m.role,
      content: i === 0 && contextPrefix ? contextPrefix + m.content : m.content
    }));

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 16000,
          thinking: { type: "enabled", budget_tokens: 10000 },
          system: SYSTEM_PROMPT,
          messages: apiMessages
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `API error ${res.status}`);
      }

      const data = await res.json();
      const text = data.content
        .filter(b => b.type === "text")
        .map(b => b.text)
        .join("");
      const thinking = data.content.find(b => b.type === "thinking");

      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: text,
          thinking: thinking ? `Extended thinking used (${Math.round(thinking.thinking?.length / 4)} tokens)` : null
        }
      ]);
    } catch (err) {
      setError(err.message);
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: `**Error:** ${err.message}\n\nPlease check your connection and try again.`
        }
      ]);
    } finally {
      setIsThinking(false);
      inputRef.current?.focus();
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      runTask();
    }
  };

  const clearAll = () => {
    setMessages([WELCOME_MSG]);
    setProjectContext("");
    setInput("");
    setError(null);
  };

  return (
    <div style={{
      display: "flex", flexDirection: "column", height: "100vh",
      background: "#0d1117", color: "#e6edf3",
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace"
    }}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:.3;transform:scale(.8)} 50%{opacity:1;transform:scale(1)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:#0d1117}
        ::-webkit-scrollbar-thumb{background:#30363d;border-radius:3px}
        textarea:focus,input:focus{outline:none!important}
        button:hover{opacity:.85!important}
      `}</style>

      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 20px", background: "#161b22",
        borderBottom: "1px solid #30363d", flexShrink: 0
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: "linear-gradient(135deg, #bc8cff, #58a6ff)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700
          }}>⚡</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#e6edf3", letterSpacing: "-0.3px" }}>
              Claude Code
            </div>
            <div style={{ fontSize: 11, color: "#8b949e" }}>
              claude-sonnet-4-6 · High Effort (10K thinking tokens)
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setShowContext(s => !s)} style={{
            background: "#21262d", border: "1px solid #30363d",
            color: "#8b949e", padding: "6px 12px", borderRadius: 6,
            cursor: "pointer", fontSize: 12
          }}>
            {showContext ? "Hide" : "Show"} Context
          </button>
          <button onClick={clearAll} style={{
            background: "#21262d", border: "1px solid #30363d",
            color: "#f85149", padding: "6px 12px", borderRadius: 6,
            cursor: "pointer", fontSize: 12
          }}>
            Clear
          </button>
        </div>
      </div>

      {/* Context Panel */}
      {showContext && (
        <div style={{
          padding: "12px 20px", background: "#161b22",
          borderBottom: "1px solid #30363d", flexShrink: 0
        }}>
          <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 6 }}>
            📁 PROJECT CONTEXT — paste your code, files, or error messages here
          </div>
          <textarea
            value={projectContext}
            onChange={e => setProjectContext(e.target.value)}
            placeholder="Paste your code, stack traces, file contents, or error messages..."
            style={{
              width: "100%", height: 100, background: "#0d1117",
              border: "1px solid #30363d", borderRadius: 6, color: "#e6edf3",
              padding: "10px 12px", fontSize: 12, lineHeight: 1.5, resize: "vertical",
              fontFamily: "'JetBrains Mono', monospace", boxSizing: "border-box"
            }}
          />
        </div>
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ animation: "fadeIn 0.2s ease" }}>
            <Message msg={msg} />
          </div>
        ))}

        {isThinking && (
          <div style={{
            display: "flex", gap: 12, padding: "16px 20px",
            background: "#161b22", animation: "fadeIn 0.2s ease"
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: "#1a1145", border: "2px solid #bc8cff", fontSize: 14
            }}>⚡</div>
            <div>
              <div style={{ fontSize: 11, color: "#bc8cff", fontWeight: 700, marginBottom: 8 }}>
                Claude Code
                <span style={{
                  marginLeft: 8, background: "#1a1145", border: "1px solid #bc8cff33",
                  color: "#bc8cff", fontSize: 10, padding: "1px 6px", borderRadius: 10
                }}>🧠 Extended Thinking...</span>
              </div>
              <div style={{ color: "#8b949e", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                Reasoning deeply about your codebase <ThinkingDots />
              </div>
              <div style={{ fontSize: 11, color: "#484f58", marginTop: 4 }}>
                High effort mode — this may take 15–30 seconds
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{
        padding: "16px 20px", background: "#161b22",
        borderTop: "1px solid #30363d", flexShrink: 0
      }}>
        {error && (
          <div style={{
            background: "#2d1b1b", border: "1px solid #f8514933",
            color: "#f85149", padding: "8px 12px", borderRadius: 6,
            fontSize: 12, marginBottom: 10
          }}>
            ⚠️ {error}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
          <div style={{ flex: 1, position: "relative" }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              disabled={isThinking}
              placeholder={isThinking ? "Thinking deeply... please wait" : "Describe your task — e.g. 'Fix the login bug for expired card users in src/payments/'"}
              rows={3}
              style={{
                width: "100%", background: "#0d1117",
                border: `1px solid ${isThinking ? "#21262d" : input.trim() ? "#bc8cff55" : "#30363d"}`,
                borderRadius: 8, color: isThinking ? "#484f58" : "#e6edf3",
                padding: "10px 12px", fontSize: 13, lineHeight: 1.5, resize: "none",
                fontFamily: "'JetBrains Mono', monospace", boxSizing: "border-box",
                transition: "border-color 0.2s"
              }}
            />
            <div style={{
              position: "absolute", bottom: 8, right: 10,
              fontSize: 10, color: "#484f58"
            }}>Enter to run · Shift+Enter for newline</div>
          </div>
          <button
            onClick={runTask}
            disabled={!input.trim() || isThinking}
            style={{
              background: (!input.trim() || isThinking) ? "#21262d" : "linear-gradient(135deg, #bc8cff, #58a6ff)",
              border: "none", color: (!input.trim() || isThinking) ? "#484f58" : "#fff",
              padding: "10px 20px", borderRadius: 8, cursor: (!input.trim() || isThinking) ? "not-allowed" : "pointer",
              fontSize: 13, fontWeight: 700, fontFamily: "monospace", height: 80,
              minWidth: 100, transition: "all 0.2s",
              display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", gap: 4
            }}
          >
            {isThinking
              ? <><div style={{ width: 16, height: 16, border: "2px solid #484f5866", borderTop: "2px solid #8b949e", borderRadius: "50%", animation: "spin 1s linear infinite" }} /><span style={{ fontSize: 10 }}>Thinking</span></>
              : <><span style={{ fontSize: 18 }}>⚡</span><span>Run Task</span></>
            }
          </button>
        </div>

        <div style={{
          display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap"
        }}>
          {["Fix the login bug", "Write tests for auth module", "Review for security issues", "Explain the codebase", "Refactor to async/await"].map(suggestion => (
            <button
              key={suggestion}
              onClick={() => setInput(suggestion)}
              disabled={isThinking}
              style={{
                background: "none", border: "1px solid #21262d",
                color: "#484f58", padding: "3px 10px", borderRadius: 20,
                cursor: "pointer", fontSize: 11, fontFamily: "monospace",
                transition: "all 0.15s"
              }}
              onMouseOver={e => { e.target.style.borderColor = "#30363d"; e.target.style.color = "#8b949e"; }}
              onMouseOut={e => { e.target.style.borderColor = "#21262d"; e.target.style.color = "#484f58"; }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
