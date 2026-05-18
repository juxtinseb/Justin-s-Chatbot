// imageGeneration.js

/**
 * Extracts a clean image prompt from user input text.
 */
export function extractImagePrompt(userInput) {
    if (!userInput || typeof userInput !== 'string') return '';

    const fillers = [
        /^(please\s+)?(can you\s+)?(generate|create|make|draw|show|give me|produce)\s+(an?\s+)?(image|picture|photo|illustration|artwork)\s+(of\s+)?/i,
        /^(i want\s+)?(an?\s+)?(image|picture|photo|illustration)\s+(of\s+)?/i,
    ];

    let prompt = userInput.trim();
    for (const pattern of fillers) {
        prompt = prompt.replace(pattern, '');
    }

    return prompt.trim() || userInput.trim();
}

/**
 * Sends a prompt to the backend server which calls the Stability AI API.
 * Returns the image as a base64 data URL.
 */

export const generateImage = async (prompt) => {
    try {
        const response = await fetch('http://localhost:5000/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        console.log('Response status:', response.status);
        const data = await response.json();
        console.log('Response data:', data);
        console.log('Data received from server:', data);
        console.log('imageUrl from data:', data.imageUrl);

        if (data.error) throw new Error(data.error);
        return data.imageUrl;
    } catch (err) {
        console.error('Full error:', err);
        throw new Error('Image generation failed: ' + err.message);
    }
};