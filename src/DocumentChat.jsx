import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Paperclip, Send, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import ollama from 'ollama/browser';
import { embedDocument, searchDocuments } from './rag';

export default function DocumentChat() {
  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setDocument(file);
    setIsProcessing(true);
    setMessages([{
      role: 'assistant',
      content: `📄 Reading **${file.name}**... Please wait!`
    }]);

    try {
      const count = await embedDocument(file);
      setChunkCount(count);
      setMessages([{
        role: 'assistant',
        content: `✅ I have read **${file.name}** and created ${count} searchable chunks. Ask me anything about it!`
      }]);
    } catch (err) {
      console.error('Document processing error:', err);
      setMessages([{
        role: 'assistant',
        content: `⚠️ Error processing document: ${err.message}`
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isTyping || isProcessing) return;

    const userMsg = { role: 'user', content: input };
    const botMsg = { role: 'assistant', content: '' };

    setMessages(prev => [...prev, userMsg, botMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // RAG - search for relevant chunks

      console.log('Searching for relevant chunks...');
      const context = await searchDocuments(input);
      console.log('Context found:', context);

      console.log('Calling Ollama...');
      const stream = await ollama.chat({
        model: 'gemma4:e4b',
        messages: [
          {
            role: 'system',
            content: `You are a helpful assistant. Answer questions based STRICTLY and ONLY on this exact context from the document. Do NOT add any information that is not explicitly written in the context below. If something is not mentioned in the context, say "This information is not in the document."\n\nContext:\n${context}`
          },
          ...messages.filter(m => m.content !== ''),
          userMsg
        ],
        stream: true,
      });

      for await (const chunk of stream) {
        setMessages(prev => {
          const updated = [...prev];
          const lastIndex = updated.length - 1;
          if (chunk.message.content) {
            updated[lastIndex] = {
              ...updated[lastIndex],
              content: updated[lastIndex].content + chunk.message.content,
            };
          }
          return updated;
        });
      }
    } catch (err) {
      console.error('Full error:', err);
      console.error('Error message:', err.message);
      console.error('Error stack:', err.stack);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: `Error: ${err.message}` },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="app-layout">
      <main className="main-content">
        {/* Back button */}

        <div style={{ padding: '1rem' }}>
          <button onClick={() => navigate('/')} className="sidebar-nav-item">
            <ArrowLeft size={18} />
            Back to Chat
          </button>
        </div>

        {/* Upload area */}

        {!document ? (
          <div className="welcome-area">
            <div className="greeting-text">
              Upload a <span className="accent">Document</span>
            </div>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
              Upload a PDF and ask me anything about it
            </p>
            <button
              className="chip"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip size={14} />
              Choose PDF
            </button>
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
          </div>
        ) : (
          <>
            {/* Document name bar */}

            <div style={{ padding: '1rem', borderBottom: '0.5px solid var(--color-border-tertiary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Paperclip size={16} />
              <span style={{ fontSize: 14 }}>{document.name}</span>
              {chunkCount > 0 && (
                <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>
                  ({chunkCount} chunks)
                </span>
              )}
              <button
                onClick={() => {
                  setDocument(null);
                  setMessages([]);
                  setChunkCount(0);
                }}
                style={{ marginLeft: 'auto', fontSize: 13, opacity: 0.5 }}
              >
                ✕ Remove
              </button>
            </div>

            {/* Messages */}

            <div className="chat-area">
              {messages.map((msg, i) => (
                <div className="message-group" key={i}>
                  <div className={`message-label ${msg.role === 'user' ? 'user' : ''}`}>
                    {msg.role === 'user' ? 'You' : 'AI'}
                  </div>
                  <div className={`message-content ${msg.role === 'user' ? 'user-content' : ''}`}>
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                </div>
              ))}
              {(isTyping || isProcessing) && (
                <div className="typing-indicator">
                  <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  {isProcessing ? 'Processing document...' : 'Thinking...'}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input box */}

            <div className="input-section fixed-bottom">
              <div className="input-card">
                <div className="input-top">
                  <textarea
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && !e.shiftKey && handleSubmit(e)
                    }
                    placeholder="Ask anything about the document..."
                  />
                </div>
                <div className="input-bottom">
                  <button
                    onClick={handleSubmit}
                    disabled={isTyping || isProcessing || !input.trim()}
                    className="send-btn"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}