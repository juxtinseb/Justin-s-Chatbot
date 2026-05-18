import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Clock, AlertCircle } from 'lucide-react';

export default function EmailSummaries() {
    const [emails, setEmails] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetchEmails();
    }, []);

    const fetchEmails = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/email-summaries');
            const data = await response.json();
            setEmails(data);
        } catch (err) {
            console.error('Error fetching emails:', err);
        } finally {
            setLoading(false);
        }
    };

    const getPriorityColor = (priority) => {
        if (priority === 'High') return '#e24b4a';
        if (priority === 'Medium') return '#f59e0b';
        return '#3B6D11';
    };

    return (
        <div className="app-layout">
            <main className="main-content" style={{ padding: '1.5rem' }}>
                {/* Back button */}
                <button
                    onClick={() => navigate('/')}
                    className="sidebar-nav-item"
                    style={{ marginBottom: '1.5rem' }}
                >
                    <ArrowLeft size={18} />
                    Back to Chat
                </button>

                <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: '0.5rem' }}>
                    📧 Email Summaries
                </h1>
                <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
                    AI generated summaries of your recent emails
                </p>

                {/* Refresh button */}

                <button
                    onClick={fetchEmails}
                    className="chip"
                    style={{ marginBottom: '1.5rem' }}
                >
                    Refresh
                </button>

                {/* Loading state */}

                {loading && (
                    <p style={{ color: 'var(--color-text-secondary)' }}>
                        Loading email summaries...
                    </p>
                )}

                {/* Empty state */}

                {!loading && emails.length === 0 && (
                    <p style={{ color: 'var(--color-text-secondary)' }}>
                        No email summaries yet. Make sure your n8n workflow is active!
                    </p>
                )}

                {/* Email cards */}

                {emails.map((email) => (
                    <div
                        key={email.id}
                        style={{
                            background: 'var(--color-background-primary)',
                            border: '0.5px solid var(--color-border-tertiary)',
                            borderRadius: 'var(--border-radius-lg)',
                            padding: '1.25rem',
                            marginBottom: '1rem'
                        }}
                    >
                        {/* Header */}

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <Mail size={16} color='var(--color-text-secondary)' />
                            <span style={{ fontSize: 14, fontWeight: 500 }}>{email.subject}</span>
                            <span
                                style={{
                                    marginLeft: 'auto',
                                    fontSize: 12,
                                    fontWeight: 500,
                                    color: getPriorityColor(email.priority),
                                    background: `${getPriorityColor(email.priority)}20`,
                                    padding: '2px 8px',
                                    borderRadius: 20
                                }}
                            >
                                {email.priority}
                            </span>
                        </div>

                        {/* From */}

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                            <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>
                                From: {email.from_email}
                            </span>
                        </div>

                        {/* Summary */}

                        <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--color-text-primary)', marginBottom: 8 }}>
                            {email.summary}
                        </p>

                        {/* Timestamp */}

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Clock size={12} color='var(--color-text-tertiary)' />
                            <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>
                                {new Date(email.created_at).toLocaleString()}
                            </span>
                        </div>
                    </div>
                ))}
            </main>
        </div>
    );
}