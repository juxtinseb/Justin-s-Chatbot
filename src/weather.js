export const getWeather = async (city) => {
    try {
        const response = await fetch('http://localhost:5000/api/weather', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ city })
        });

        const data = await response.json();

        if (data.error) throw new Error(data.error);

        return {
            city: data.name,
            country: data.sys.country,
            temperature: data.main.temp,
            feelsLike: data.main.feels_like,
            humidity: data.main.humidity,
            description: data.weather[0].description,
            windSpeed: data.wind.speed,
            minTemp: data.main.temp_min,
            maxTemp: data.main.temp_max
        };
    } catch (err) {
        console.error('Weather error:', err);
        throw new Error('Weather fetch failed: ' + err.message);
    }
};

export const extractCity = (message) => {
    const patterns = [
        /weather (?:in|at|for) ([a-zA-Z\s]+)/i,
        /(?:in|at|for) ([a-zA-Z\s]+) weather/i,
        /temperature (?:in|at|for) ([a-zA-Z\s]+)/i,
        /how(?:'s| is) (?:the )?weather (?:in|at) ([a-zA-Z\s]+)/i,
    ];

    for (const pattern of patterns) {
        const match = message.match(pattern);
        if (match) return match[1].trim();
    }

    return null;
};