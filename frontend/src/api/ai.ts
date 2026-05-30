export const generateTaskDecomposition = async (taskTitle: string): Promise<string> => {
    const apiKey = import.meta.env.VITE_GROQ_API_KEY;
    
    if (!apiKey) {
        throw new Error("Groq API key not found in .env file");
    }

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.1-8b-instant", // Самая быстрая бесплатная модель
                messages: [
                    {
                        role: "system",
                        content: "You are a task decomposer. Output 3-5 highly actionable subtasks for the user's task.\nRULES:\n1. Output ONLY a raw markdown checklist using '- [ ] '.\n2. NO introductory text, headers, or concluding text.\n3. Write in the same language as the user's prompt.\n4. IMPORTANT: Formulate tasks as a personal to-do list for a student or worker. Assume the user is the one doing the learning or working (e.g. they are taking the exam, not giving it). Use natural, simple phrasing."
                    },
                    {
                        role: "user",
                        content: `Break down this task: "${taskTitle}"`
                    }
                ],
                temperature: 0.5,
                max_tokens: 250,
            })
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content.trim();
    } catch (error) {
        console.error("AI Generation failed:", error);
        throw error;
    }
};
