import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GoogleGenAI } from "@google/genai";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface DiaryEntry {
  id: string;
  date: string;
  content: string;
  weather: string;
  location: string;
  keywords: string[];
  backgroundUrl: string;
  poetry: string;
  quote: string;
}

export const WEATHER_TYPES = {
  SUNNY: 'Sunny',
  CLOUDY: 'Cloudy',
  RAINY: 'Rainy',
  SNOWY: 'Snowy',
  MISTY: 'Misty',
};

export const SEASONS = {
  SPRING: 'Spring',
  SUMMER: 'Summer',
  AUTUMN: 'Autumn',
  WINTER: 'Winter',
};

export function getSeason(date: Date): string {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return SEASONS.SPRING;
  if (month >= 5 && month <= 7) return SEASONS.SUMMER;
  if (month >= 8 && month <= 10) return SEASONS.AUTUMN;
  return SEASONS.WINTER;
}

// AI Image Generation Service
export async function generateVibeWithAI(weather: string, location: string, date: Date, apiKey: string) {
  const ai = new GoogleGenAI({ apiKey });
  const season = getSeason(date);
  const dateStr = date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });

  // 1. Generate Prompt and Metadata (Poetry/Quote)
  const metaResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    config: { responseMimeType: "application/json" },
    contents: `You are a poetic curator for a diary app. 
    Location: ${location}, Date: ${dateStr}, Season: ${season}, Weather: ${weather}.
    Based on the location's local phenology (物候), landmarks, and current weather, provide:
    1. A detailed image generation prompt (English) for a "cinematic, vintage film style, rich textures, serene and elegant" background. Include specific local flowers, trees, or landmarks if applicable. Ensure the image has sufficient contrast, depth, and visible details.
    2. A matching classical Chinese poem (竖排书法风格).
    3. A matching English inspirational quote.
    4. 4 keywords for the entry.
    
    Return JSON: { "imagePrompt": string, "poetry": string, "quote": string, "keywords": string[] }`
  });

  const meta = JSON.parse(metaResponse.text);

  // 2. Generate Image
  const imageResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: meta.imagePrompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: "16:9",
      },
    },
  });

  let imageUrl = '';
  for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageUrl = `data:image/png;base64,${part.inlineData.data}`;
      break;
    }
  }

  return {
    backgroundUrl: imageUrl || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1000',
    poetry: meta.poetry,
    quote: meta.quote,
    keywords: meta.keywords
  };
}

export const VIBE_MAP: Record<string, any> = {
  [`${SEASONS.SPRING}_${WEATHER_TYPES.RAINY}`]: {
    bg: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&q=80&w=1000',
    poetry: '小雨纤纤风细细，\n万家杨柳属涟漪。',
    quote: 'Spring is when you feel like whistling even with a shoe full of slush.',
  },
  // ... rest of the map as fallback
  'default': {
    bg: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1000',
    poetry: '行到水穷处，\n坐看云起时。',
    quote: 'Nature does not hurry, yet everything is accomplished.',
  }
};

export function getVibe(weather: string, date: Date) {
  const season = getSeason(date);
  const key = `${season}_${weather}`;
  return VIBE_MAP[key] || VIBE_MAP['default'];
}
