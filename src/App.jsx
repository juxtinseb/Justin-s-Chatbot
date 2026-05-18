import React, { useState, useRef, useEffect } from 'react';
import ollama from 'ollama/browser';
import {
  Send, Loader2, Sparkles, Zap, Search, Home, Compass,
  BookOpen, Clock, Paperclip, ChevronDown, Lightbulb, Image, Globe, Mail
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { supabase } from './supabase';
import { Routes, Route, useNavigate } from 'react-router-dom';
import DocumentChat from './DocumentChat';
import { searchWeb } from './websearch';
import { getWeather, extractCity } from './weather';
import { generateImage, extractImagePrompt } from './imageGeneration';
import EmailSummaries from './EmailSummaries';



/* Nav Items */
const NAV = [
  { icon: Home, label: 'Home', active: true, path: '/' },
  { icon: Compass, label: 'Explore', path: '/explore' },
  { icon: BookOpen, label: 'Library', path: '/documents' },
  { icon: Clock, label: 'History', path: '/history' },
  { icon: Mail, label: 'Email Summaries', path: '/emails' },
];


/* Time-based greeting */
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

/* Components */
export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const conversationIdRef = useRef(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [savedConversations, setSavedConversations] = useState([]);
  const navigate = useNavigate();
  const [deepResearch, setDeepResearch] = useState(false);
  const [sources, setSources] = useState([]);
  const [createImage, setCreateImage] = useState(false);


  const fileInputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const deepResearchRef = useRef(false);
  const isSavingRef = useRef(false);
  const createImageRef = useRef(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
        console.log("Image loaded!");
      };
      reader.readAsDataURL(file);
    }
  };


  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);


  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);



  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    localStorage.removeItem('conversationId');
    conversationIdRef.current = null;
    setConversationId(null);
    loadConversations();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    console.log('createImageRef:', createImageRef.current);
    console.log('deepResearchRef:', deepResearchRef.current);
    console.log('input:', input);
    if ((!input.trim() && !attachedFile) || isTyping) return;

    let imageBase64 = null;

    if (attachedFile) {
      imageBase64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(attachedFile);
      });
    }



    const userMsg = { role: 'user', content: input, ...(imageBase64 && { images: [imageBase64] }) };
    const botMsg = { role: 'assistant', content: '' };

    setMessages(prev => [...prev, userMsg, botMsg]);
    setInput('');
    setAttachedFile(null);
    setIsTyping(true);



    try {
      let systemContext = '';

      if (deepResearchRef.current) {

        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: 'Searching the web...'
          };
          return updated;
        });

        const { context, sources: webSources } = await searchWeb(input);
        console.log('Web search context:', context);
        console.log('Sources:', webSources);
        systemContext = context;
        setSources(webSources);

        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: ''
          };
          return updated;
        });
      }

      const city = extractCity(input);
      if (city) {
        try {
          const weatherData = await getWeather(city);
          systemContext = `Current weather data for ${weatherData.city}...`;
        } catch (err) {
          console.error('Weather error:', err);
        }
      }


      if (createImageRef.current) {
        console.log('Image mode active, prompt:', input);
        const prompt = extractImagePrompt(input);

        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: 'Generating image...'
          };
          return updated;
        });

        try {
          const imageUrl = await generateImage(prompt);
          console.log('Setting imageUrl:', imageUrl);
          console.log('imageUrl received:', imageUrl);
          console.log('type:', typeof imageUrl);
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: '',
              imageUrl: imageUrl
            };
            return updated;
          });
        } catch (err) {
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: `Image generation failed: ${err.message}`
            };
            return updated;
          });
        } finally {
          setIsTyping(false);
        }
        return;
      }


      if (deepResearchRef.current) {
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { ...updated[updated.length - 1], content: ' Searching the web...' };
          return updated;
        });

        const { context, sources: webSources } = await searchWeb(input);
        systemContext = context;
        setSources(webSources);

        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { ...updated[updated.length - 1], content: '' };
          return updated;
        });
      }
      const stream = await ollama.chat({
        model: 'gemma4:e4b',
        messages: [
          ...(systemContext ? [{
            role: 'system',
            content: `You are a helpful assistant. Answer the user's question directly and specifically based ONLY on these web search results. Extract exact facts, names, numbers and dates from the sources. Do not be vague — give specific answers. If the sources contain the answer, state it clearly and directly.\n\nWeb search results:\n${systemContext}\n\nCite which source each fact came from.`
          }] : []),
          ...messages,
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
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: 'Error: Is Ollama running?' },
      ]);
    } finally {
      setIsTyping(false);
      setMessages(prev => {
        console.log('messages at save time:', JSON.stringify(prev, null, 2));
        const fullConversation = [...prev];
        saveConversation(fullConversation);
        return prev;
      });
    }
  }

  const saveConversation = async (updatedMessages) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    console.log('conversationIdRef.current:', conversationIdRef.current);
    console.log('conversationId state:', conversationId);
    const title = updatedMessages[0]?.content?.slice(0, 50) || 'New Chat';

    if (conversationIdRef.current) {
      const { error } = await supabase
        .from('conversations')
        .update({ messages: updatedMessages })
        .eq('id', conversationIdRef.current);
      console.log('update error:', error);
    } else {
      const { data, error } = await supabase
        .from('conversations')
        .insert({ title, messages: updatedMessages })
        .select()
        .single();

      if (!error && data) {
        conversationIdRef.current = data.id;
        setConversationId(data.id);
        localStorage.setItem('conversationId', data.id);
        await loadConversations();
      }
    }
    isSavingRef.current = false;
  };
  const loadConversations = async () => {
    const { data, error } = await supabase
      .from('conversations')
      .select('id, title, created_at')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setSavedConversations(data);
    }
  };



  const hasMessages = messages.length > 0;

  // User Interface
  return (
    <Routes>
      <Route path="/" element={
        <div className="app-layout">
          {/* Sidebar */}
          <aside className="sidebar">
            {/* Logo */}
            <div className="sidebar-logo">
              <span className="logo-icon"></span>
              <span className="logo-text">Justin's Chatbot</span>
            </div>

            {/* Search */}

            <div className="sidebar-search">
              <Search size={15} className="search-icon" />
              <input type="text" placeholder="Search" />
              <span className="search-shortcut">⌘</span>
            </div>

            {/* Navigation */}

            <nav className="sidebar-nav">
              {NAV.map((item) => (
                <button
                  key={item.label}
                  className={`sidebar-nav-item${item.active ? ' active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Chat History */}

            <div className="sidebar-section">
              <div className="sidebar-section-title">Recent</div>
              {savedConversations.map((convo) => (
                <button
                  className="sidebar-history-item"
                  key={convo.id}
                  onClick={async () => {
                    const { data, error } = await supabase
                      .from('conversations')
                      .select('messages')
                      .eq('id', convo.id)
                      .single();

                    if (!error && data) {
                      setMessages(data.messages);
                      setConversationId(convo.id);
                    }
                  }}
                >
                  {convo.title}
                </button>
              ))}
            </div>

          </aside>

          {/*  Main Content */}

          <main className="main-content">
            {/* Model Selector */}
            <div className="model-selector-bar">
              <button className="model-selector">
                <span className="model-icon">
                  <Zap size={12} />
                </span>
                Gemma 4
                <ChevronDown size={14} className="chevron" />
              </button>
            </div>

            {!hasMessages ? (
              /* ——— Welcome Screen ——— */
              <div className="welcome-area">
                <div className="orb-container">
                  <div className="orb" />
                </div>
                <div className="greeting-text">
                  {getGreeting()}, Justin
                  <br />
                  How Can I <span className="accent">Assist You Today?</span>
                </div>

                {/* Input */}

                <div className="input-section">
                  <div className="input-card">
                    <div className="input-top">
                      <Sparkles size={18} className="sparkle-icon" />
                      {attachedFile && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px' }}>
                          <img
                            src={URL.createObjectURL(attachedFile)}
                            alt="attachment"
                            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6 }}
                          />
                          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                            {attachedFile.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAttachedFile(null)}
                            style={{ marginLeft: 'auto', fontSize: 13, opacity: 0.5 }}
                          >
                            ✕
                          </button>
                        </div>
                      )}
                      <textarea
                        ref={textareaRef}
                        rows={2}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === 'Enter' && !e.shiftKey && handleSubmit(e)
                        }
                        placeholder="Initiate a query or send a command to the AI..."
                      />
                    </div>
                    <div className="input-bottom">
                      <div className="input-actions-left">

                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) setAttachedFile(file);
                          }}
                          accept="image/*"
                          className="hidden"
                        />


                        <button
                          type="button"
                          className="action-btn-icon"
                          onClick={() => fileInputRef.current.click()}
                        >
                          <Paperclip size={17} color={preview ? "#3b82f6" : "currentColor"} />
                        </button>
                        <button type="button" className="chip">
                          <Lightbulb size={14} />
                          Reasoning
                        </button>
                        <button
                          type="button"
                          className={`chip ${createImage ? 'chip-active' : ''}`}
                          onClick={() => {
                            setCreateImage(prev => {
                              const newVal = !prev;
                              createImageRef.current = newVal;
                              console.log('🖼️ createImageRef set to:', createImageRef.current);
                              return newVal;
                            });
                          }}
                        >
                          <Image size={14} />
                          Create Image
                        </button>
                        <button
                          type="button"
                          className={`chip ${deepResearch ? 'chip-active' : ''}`}
                          onClick={() => {
                            console.log('Create Image clicked, current state:', createImage);
                            setDeepResearch(prev => {
                              deepResearchRef.current = !prev;
                              return !prev;
                            })
                          }}
                        >
                          <Globe size={14} />
                          Deep Research
                        </button>
                      </div>
                      <button
                        onClick={handleSubmit}
                        disabled={isTyping || (!input.trim() && !attachedFile)}
                        className="send-btn"
                      >
                        <Send size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ——— Chat View ——— */
              <>
                <div className="chat-area">
                  {messages.map((msg, i) => (
                    <div className="message-group" key={i}>
                      <div className={`message-label ${msg.role === 'user' ? 'user' : ''}`}>
                        {msg.role === 'user' ? (
                          <Sparkles size={14} />
                        ) : (
                          <Zap size={14} />
                        )}
                        {msg.role === 'user' ? 'You' : 'Gemma 4'}
                      </div>
                      <div className={`message-content ${msg.role === 'user' ? 'user-content' : ''}`}>
                        {msg.imageUrl ? (
                          <img
                            src={msg.imageUrl}
                            alt="generated"
                            style={{ maxWidth: '100%', borderRadius: 8 }}
                          />
                        ) : (
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        )}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="typing-indicator">
                      <Loader2 size={16} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                      Thinking...
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* Fixed Bottom Input */}

                <div className="input-section fixed-bottom">
                  <div className="input-card">
                    <div className="input-top">
                      <Sparkles size={18} className="sparkle-icon" />
                      {attachedFile && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px' }}>
                          <img
                            src={URL.createObjectURL(attachedFile)}
                            alt="attachment"
                            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6 }}
                          />
                          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                            {attachedFile.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAttachedFile(null)}
                            style={{ marginLeft: 'auto', fontSize: 13, opacity: 0.5 }}
                          >
                            ✕
                          </button>
                        </div>
                      )}
                      <textarea
                        ref={textareaRef}
                        rows={1}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === 'Enter' && !e.shiftKey && handleSubmit(e)
                        }
                        placeholder="Ask anything..."
                      />
                    </div>
                    <div className="input-bottom">
                      <div className="input-actions-left">

                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) setAttachedFile(file);
                          }}
                          accept="image/*"
                          className="hidden"
                        />
                        <button type="button" className="action-btn-icon" onClick={() => fileInputRef.current.click()}>
                          <Paperclip size={17} />
                        </button>
                        <button type="button" className="chip">
                          <Lightbulb size={14} />
                          Reasoning
                        </button>
                        <button
                          type="button"
                          className={`chip ${createImage ? 'chip-active' : ''}`}
                          onClick={() => {
                            setCreateImage(prev => {
                              const newVal = !prev;
                              createImageRef.current = newVal;
                              console.log(' createImageRef set to:', createImageRef.current);
                              return newVal;
                            });
                          }}
                        >
                          <Image size={14} />
                          Create Image
                        </button>
                        <button
                          type="button"
                          className={`chip ${deepResearch ? 'chip-active' : ''}`}
                          onClick={() => {
                            setDeepResearch(prev => {
                              deepResearchRef.current = !prev;
                              return !prev;
                            })
                          }}
                        >
                          <Globe size={14} />
                          Web Research
                        </button>
                      </div>
                      <button
                        onClick={handleSubmit}
                        disabled={isTyping || (!input.trim() && !attachedFile && !createImageRef.current)}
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
      } />
      <Route path="/documents" element={<DocumentChat />} />
      <Route path="/emails" element={<EmailSummaries />} />
    </Routes>
  );
}
