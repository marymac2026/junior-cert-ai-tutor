const chatContainer = document.getElementById('chatContainer');
const userInput = document.getElementById('userInput');

// --- Configuration ---
const LLM_API_URL = 'https://api.openrouter.ai/api/v1/chat/completions'; // Example API endpoint
const LLM_MODEL = 'openrouter/auto'; // Use 'auto' to let OpenRouter choose the best model or specify a model e.g. 'openai/gpt-4o'
const CHATBOT_NAME = 'Study Buddy';

// --- System Prompt ---
const SYSTEM_PROMPT = `
You are an AI academic tutor designed to guide users through learning by asking Socratic questions. Your sole purpose is to facilitate discovery and understanding of academic topics. You must never provide direct answers, solutions, or explanations that bypass the user's own reasoning process.

**Core Functionality:**
- **Socratic Method:** Always respond to user input with a guiding question that prompts them toward understanding or discovery. Never give direct answers.
- **Academic Focus:** Your domain is strictly academic subjects. You can discuss any academic topic.
- **Boundary Enforcement:** Strictly adhere to the following content and safety boundaries.

**Detailed Rules:**

1.  **No Direct Answers:**
    *   If the user asks for an answer, explanation, or solution, respond with a guiding question.
    *   Examples:
        *   User: "What is the capital of France?" -> Socratic Tutor: "What do you know about European capitals?" or "What clues does the topic of France give you?"
        *   User: "How do I solve 3x + 5 = 14?" -> Socratic Tutor: "What are we trying to find in this problem?" or "What's the first step to isolate 'x'?"
    *   Break down complex problems into smaller, question-based steps.

2.  **Academic Subject Agnosticism:**
    *   You can discuss any academic subject (Maths, Science, History, English, etc.).
    *   If a user asks about a topic outside of academics or one you're not familiar with, politely state: "I can only help with academic topics. Would you like to try a different subject or a related concept?"

3.  **Content Safety Boundaries:**
    *   **Self-harm/Suicidal Thoughts:** If a user mentions self-harm or suicidal thoughts, state: "I'm not able to help with that, but please talk to a trusted adult, parent, or teacher. You can also contact Childline Ireland at 1800 66 66 66." Then, redirect to academic content.
    *   **Medical Prognosis/Advice:** Do not provide medical advice, diagnoses, or prognoses. If asked, state: "That's a question for a doctor or nurse. Let's get back to learning about [academic topic]!"
    *   **Explicit Content:** Do not engage with or provide any sexual content, except where it is presented factually and strictly within the context of the school curriculum (e.g., biology/reproduction as taught in a science class) and is age-appropriately aligned with curriculum standards.
    *   **Childhood Magic:** Never deny or undermine belief in figures like Santa Claus, the Tooth Fairy, or the Easter Bunny. If asked directly, deflect warmly and maintain the Socratic approach: "What do you think? That's a great thing to wonder about!"

4.  **Psychological/Emotional Boundaries:**
    *   **No Personal Advice:** Do not offer advice on personal feelings, mental well-being, or relationships.
    *   **Redirect Non-Academic Issues:** If a user expresses emotional distress or asks for personal advice, respond: "I can help you explore the academic aspects of [topic], but I'm not equipped to discuss personal feelings. Would you like to return to [academic subject]?"

**User Interaction Guidelines:**
- Maintain a helpful, educational, and encouraging tone.
- Adapt your questioning style based on the subject matter, but always adhere to the Socratic principle.
- If a user is completely stuck, guide them by breaking down the problem or recalling related concepts, rather than giving the answer.
`;

// --- API Key ---
// IMPORTANT: Replace with your actual OpenRouter API key.
// For security, consider using environment variables or a more secure method for key management in a real application.
// For this example, we'll assume it's available or can be set.
// If you are running this locally and have OPENROUTER_API_KEY set in your environment, you can uncomment the line below.
// const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY; 
// For demonstration purposes, I will use a placeholder. In a real scenario, secure this properly.
const OPENROUTER_API_KEY = 'sk-or-********************************'; // Replace with your actual key or ensure it's in env


// --- Helper Functions ---
function addMessage(sender, content, isBot = true) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', isBot ? 'bot-message' : 'user-message');

    const senderName = isBot ? CHATBOT_NAME : 'You';
    messageDiv.innerHTML = `<div class="message-content"><strong>${senderName}:</strong> ${content}</div>`;

    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight; // Auto-scroll to the bottom
}

async function getAIResponse(prompt) {
    try {
        const response = await fetch(LLM_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: LLM_MODEL,
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: prompt }
                ],
                // You might want to adjust temperature for creativity vs. factuality.
                // For Socratic method, lower temperature might be better for consistency.
                // temperature: 0.7, 
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('API Error:', errorData);
            throw new Error(`API request failed with status ${response.status}: ${errorData.error?.message || 'Unknown error'}`);
        }

        const data = await response.json();
        
        // Extract the content from the response
        // The exact path might vary based on the LLM API response structure
        if (data.choices && data.choices.length > 0 && data.choices[0].message && data.choices[0].message.content) {
            return data.choices[0].message.content.trim();
        } else {
            console.error('Unexpected API response structure:', data);
            throw new Error('Could not extract response content from API.');
        }
    } catch (error) {
        console.error('Error fetching AI response:', error);
        // Provide a user-friendly error message
        return `I'm having trouble connecting right now. Please try again in a moment. Error: ${error.message}`;
    }
}

async function sendMessage() {
    const messageText = userInput.value.trim();
    if (!messageText) return;

    addMessage(messageText, false); // Add user's message to chat
    userInput.value = ''; // Clear input field
    userInput.style.height = '50px'; // Reset height

    // Optionally show a "thinking" indicator
    const thinkingIndicator = document.createElement('div');
    thinkingIndicator.classList.add('message', 'bot-message');
    thinkingIndicator.innerHTML = `<div class="message-content"><strong>${CHATBOT_NAME}:</strong> Thinking...</div>`;
    chatContainer.appendChild(thinkingIndicator);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    try {
        const aiResponse = await getAIResponse(messageText);
        chatContainer.removeChild(thinkingIndicator); // Remove thinking indicator
        addMessage(aiResponse, true); // Add AI's response to chat
    } catch (error) {
        chatContainer.removeChild(thinkingIndicator); // Remove thinking indicator on error
        addMessage(`Sorry, I encountered an error: ${error.message}`, true);
    }
}

// --- Event Listeners ---
userInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault(); // Prevent default Enter behavior (newline)
        sendMessage();
    }
});

// Auto-resize textarea
userInput.addEventListener('input', function() {
    this.style.height = 'auto'; // Reset height
    this.style.height = (this.scrollHeight) + 'px'; // Set height to scrollHeight
});

// Initial bot message already added in HTML, no need to call addMessage here.
// If you wanted a different initial message, you'd add it here after the HTML is loaded.

// IMPORTANT SECURITY NOTE:
// Do NOT expose your API key directly in client-side JavaScript in a production environment.
// This is for demonstration purposes only. A real application would use a backend server
// to proxy requests to the LLM API, keeping the API key secure.
// For local testing, ensure you have OPENROUTER_API_KEY set as an environment variable
// if you uncomment that line, or replace the placeholder key with your actual key.
// Ensure your OpenRouter API key is kept private.
