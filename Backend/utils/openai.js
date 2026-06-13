import Groq from "groq-sdk";
import "dotenv/config";

const groq = new Groq({ 
    apiKey: process.env.OPENAI_API_KEY 
});

/**
 * Fetches completion from Groq API handles both text strings and full message arrays.
 * * @param {string|Array} incomingContent - The user's prompt string or the complete thread message array.
 */
const getOpenAIAPIResponse = async (incomingContent) => {
    try {
        // 1. Build the messages payload dynamically
        let finalMessages = [];

        if (Array.isArray(incomingContent)) {
            // If the incoming data is already a formatted array, use it directly
            finalMessages = incomingContent;
        } else {
            // Fallback: If it's just a raw text string, build the standard user payload
            finalMessages = [
                { 
                    role: "system", 
                    content: "You are an expert developer assistant. Always provide clean, complete code snippets inside standard markdown blocks. Avoid short, cut-off, or conversational placeholders." 
                },
                { 
                    role: "user", 
                    content: incomingContent 
                }
            ];
        }

        // 2. Execute the API compilation payload
        const chatCompletion = await groq.chat.completions.create({
            messages: finalMessages,
            model: "llama-3.1-8b-instant",
            max_tokens: 2048, // Generates large structural responses cleanly without clipping
            temperature: 0.3  // Lower temperature produces deterministic, accurate coding layouts
        });

        const reply = chatCompletion.choices[0]?.message?.content;
        
        // 3. Robust Mongoose Validation Safety Net
        // If the reply string is empty or undefined, return a fallback instead of triggering a database schema crash
        return reply && reply.trim() !== "" 
            ? reply 
            : "System Error: The AI model processed your code request but returned an empty structural payload. Please refine your instruction context.";

    } catch (err) {
        console.error("[Groq API System Catch Error]", err.message);
        return "Backend Connection Error: Unable to extract data from the AI inference layer.";
    }
};

export default getOpenAIAPIResponse;