import "./ChatWindow.css";
import Chat from "./Chat.jsx";
import { MyContext } from "./MyContext.jsx";
import { useContext, useState, useEffect, useCallback, useRef } from "react";
import { ScaleLoader } from "react-spinners";

// Updated: Uses environment variable for production deployment, falls back to localhost
const API_ENDPOINT = import.meta.env.VITE_API_URL || "http://localhost:8080/api/chat";

function ChatWindow() {
    // ── Context ────────────────────────────────────────────────────────────
    const {
        prompt,
        setPrompt,
        reply,
        setReply,
        currThreadId,
        setPrevChats,
        setNewChat
    } = useContext(MyContext);

    // ── Local State ────────────────────────────────────────────────────────
    const [loading, setLoading]   = useState(false);
    const [isOpen, setIsOpen]     = useState(false);
    const [error, setError]       = useState(null);

    // ── Ref Strategy to Stop Prompt Dependency Race Conditions ─────────────
    const activePromptRef = useRef("");

    // Keep the ref synchronized with what the user is typing
    useEffect(() => {
        activePromptRef.current = prompt;
    }, [prompt]);

    // ── Send Message to Backend ────────────────────────────────────────────
    const getReply = useCallback(async () => {
        const currentPromptValue = activePromptRef.current.trim();
        if (!currentPromptValue || loading) return; // prevent empty sends or double triggers

        setLoading(true);
        setNewChat(false);
        setError(null);
        setPrompt(""); // Clear the input bar immediately to give snappy UI feedback

        const options = {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                message: currentPromptValue,
                threadId: currThreadId
            })
        };

        try {
            const response = await fetch(API_ENDPOINT, options);

            if (!response.ok) {
                throw new Error(`Server error: ${response.status}`);
            }

            const data = await response.json();
            
            // Explicitly pass what was sent alongside the reply to append cleanly
            setPrevChats(prev => [
                ...prev,
                { role: "user",      content: currentPromptValue },
                { role: "assistant", content: data.reply  }
            ]);
            
            setReply(data.reply);
        } catch (err) {
            if (typeof window !== "undefined" && window.location.hostname === "localhost") {
                console.error("[ChatWindow] fetch error:", err.message);
            }
            // Restore the prompt text if the server call crashed so the user doesn't lose it
            setPrompt(currentPromptValue);
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    }, [currThreadId, loading, setNewChat, setPrevChats, setPrompt, setReply]);

    // ── Keyboard Handler ───────────────────────────────────────────────────
    const handleKeyDown = useCallback((e) => {
        if (e.key === "Enter") {
            e.preventDefault(); // Prevents input event spilling into focused DOM buttons
            if (!loading) {
                getReply();
            }
        }
    }, [getReply, loading]);

    // ── Dropdown Toggle ────────────────────────────────────────────────────
    const toggleDropdown = useCallback(() => {
        setIsOpen(prev => !prev);
    }, []);

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <div className="chatWindow">

            {/* Navbar */}
            <div className="navbar">
                <span>
                    SigmaGPT <i className="fa-solid fa-chevron-down" aria-hidden="true"></i>
                </span>
                <div
                    className="userIconDiv"
                    onClick={toggleDropdown}
                    aria-label="User menu"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            toggleDropdown();
                        }
                    }}
                >
                    <span className="userIcon">
                        <i className="fa-solid fa-user" aria-hidden="true"></i>
                    </span>
                </div>
            </div>

            {/* Profile Dropdown */}
            {isOpen && (
                <div className="dropDown" role="menu">
                    <div className="dropDownItem" role="menuitem">
                        <i className="fa-solid fa-gear" aria-hidden="true"></i> Settings
                    </div>
                    <div className="dropDownItem" role="menuitem">
                        <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i> Upgrade plan
                    </div>
                    <div className="dropDownItem" role="menuitem">
                        <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i> Log out
                    </div>
                </div>
            )}

            {/* Chat Messages */}
            <Chat />

            {/* Loading Spinner */}
            {loading && (
                <ScaleLoader
                    color="#fff"
                    aria-label="Loading response"
                />
            )}

            {/* Error Message */}
            {error && (
                <p className="errorMsg" role="alert">{error}</p>
            )}

            {/* Chat Input Area */}
            <div className="chatInput">
                <div className="inputBox">
                    <input
                        type="text"
                        placeholder="Ask anything"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={loading}
                        aria-label="Chat input"
                    />
                    <div
                        id="submit"
                        onClick={getReply}
                        role="button"
                        aria-label="Send message"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                getReply();
                            }
                        }}
                    >
                        <i className="fa-solid fa-paper-plane" aria-hidden="true"></i>
                    </div>
                </div>
                <p className="info">
                    SigmaGPT can make mistakes. Check important info. See Cookie Preferences.
                </p>
            </div>

        </div>
    );
}

export default ChatWindow;