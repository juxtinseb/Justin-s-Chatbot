import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { tavily } from "@tavily/core";
import { createClient } from '@supabase/supabase-js';

const app = express();
app.use(cors());
app.use(express.json());

// Tavily search enpoint
const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

app.post('/api/search', async (req, res) => {
    try {
        const { query } = req.body;
        const response = await tvly.search(query, {
            searchDepth: "advanced",
            maxResults: 5,
            includeAnswer: true
        });
        res.json(response);
    } catch (error) {
        res.status(500).json({ error: "Search failed" });
    }
});

// Weather endpoint
app.post('/api/weather', async (req, res) => {
    const { city } = req.body;
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${process.env.WEATHER_API_KEY}&units=metric`
        );
        const data = await response.json();
        if (data.cod !== 200) {
            return res.status(404).json({ error: `City not found: ${city}` });
        }
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Image generation endpoint
app.post('/api/generate', async (req, res) => {
    const { prompt } = req.body;
    console.log('Generating image for prompt:', prompt);
    try {
        const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;
        console.log('Generated URL:', imageUrl);
        res.json({ imageUrl });
    } catch (err) {
        console.error('Server error:', err);
        res.status(500).json({ error: err.message });
    }
});


app.post('/api/summarize-email', async (req, res) => {
    const { subject, from, body } = req.body;
    try {
        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'gemma4:e4b',
                messages: [
                    {
                        role: 'system',
                        content: `You are an email assistant. Analyze the email and provide:
1. A brief summary (2-3 sentences)
2. Key action items if any
3. Priority level (High/Medium/Low)
4. Suggested reply if needed`
                    },
                    {
                        role: 'user',
                        content: `From: ${from}
Subject: ${subject}
Email content: ${body}`
                    }
                ],
                stream: false
            })
        });

        const data = await response.json();
        res.json({ summary: data.message.content });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/save-email-summary', async (req, res) => {
    const { from_email, subject, summary, original_snippet } = req.body;

    try {
        // Extract priority from summary

        let priority = 'Medium';
        if (summary.toLowerCase().includes('high priority') ||
            summary.toLowerCase().includes('urgent')) {
            priority = 'High';
        } else if (summary.toLowerCase().includes('low priority') ||
            summary.toLowerCase().includes('not urgent')) {
            priority = 'Low';
        }

        const { data, error } = await supabase
            .from('email_summaries')
            .insert({
                from_email,
                subject,
                summary,
                priority,
                original_snippet
            })
            .select()
            .single();

        if (error) throw error;
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/email-summaries', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('email_summaries')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(10);

        if (error) throw error;
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/test', (req, res) => {
    res.json({ status: 'Server is running!' });
});

app.listen(5000, () => console.log('Backend running on http://localhost:5000'));