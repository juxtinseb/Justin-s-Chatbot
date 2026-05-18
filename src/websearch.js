

export const searchWeb = async (question) => {
  try {
    const response = await fetch('http://localhost:5000/api/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: question })
    });

    if (!response.ok) {
      throw new Error(`Local backend error: ${response.status}`);
    }

    const data = await response.json();

    const context = data.results
      .map(r => `Title: ${r.title}\nSource: ${r.url}\nContent: ${r.content}`)
      .join('\n\n');

    const sources = data.results.map(r => ({
      title: r.title,
      url: r.url
    }));

    return { context, sources, answer: data.answer };

  } catch (err) {
    console.error('Web search error:', err);
    throw new Error('Web search failed: ' + err.message);
  }
};