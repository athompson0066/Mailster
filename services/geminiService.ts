
import { GoogleGenAI, Type } from "@google/genai";
import type { Branding, ContentBlock, EmailData, EmailQualityReport } from '../types';

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. AI features will be disabled.");
}

const SAFETY_SETTINGS = [
    { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
    { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
    { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' }
];

export const checkEmailQuality = async (data: EmailData): Promise<EmailQualityReport> => {
  if (!process.env.API_KEY) throw new Error("API_KEY not set.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const contentSummary = data.contentBlocks.map(b => b.content).join('\n');
  const prompt = `Analyze this email for marketing quality, clarity, and spam triggers.
  Subject: ${data.subject}
  Content: ${contentSummary}
  
  Return a JSON object with:
  - score: (0-100)
  - issues: string[] (potential problems)
  - recommendations: string[] (how to improve)`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { responseMimeType: "application/json" }
  });

  return JSON.parse(response.text || '{}');
};

export const generateEmailCopy = async (prompt: string): Promise<string> => {
  if (!process.env.API_KEY) {
    return "AI is not configured. Please set the API_KEY environment variable.";
  }
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate concise and engaging email copy for the following prompt. The copy should be suitable for a marketing email. Only return the text content, without any formatting or markdown.

      Prompt: "${prompt}"`,
      config: {
        safetySettings: SAFETY_SETTINGS,
      }
    });
    
    return response.text || "No content generated. The prompt might have been blocked.";
  } catch (error) {
    console.error("Error generating email copy:", error);
    return "Sorry, I encountered an error generating the copy. Please try again.";
  }
};

export const runAgentCrew = async (url: string, missionGoal: string): Promise<EmailData> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
  }

  const crewPrompt = `
    TASK: You are a Crew of Specialized AI Agents collaborating to build a premium, high-conversion cold email.
    
    CLIENT WEBSITE: ${url}
    MISSION CONTEXT AND SPECIFIC AGENT TASKS:
    ${missionGoal}

    ADDITIONAL MANDATORY REQUIREMENTS:
    
    1. BRANDING & LAYOUT:
       - DO NOT use grey backgrounds for standard content blocks. All content blocks MUST have backgroundColor: "#FFFFFF".
       - Set headerAlignment: "left".
       - Use a modern, card-based layout with appropriate spacing.

    2. CALL TO ACTION (CTA):
       - ONLY the final CTA section should have a contrasting background color (e.g., a soft tint of the primary color).
       - Make the CTA button "highly engaging" with action-oriented, uppercase text (e.g. "🚀 REQUEST A DETAILED PROPOSAL AND PRICING BREAKDOWN").
       - The button should be high-contrast and stand out.

    3. SIGNATURE:
       - You MUST append this EXACT signature to the end of the final text block:
         Best,
         Albert Thompson
         Aiolos Media
         [aiolosmedia.com](https://www.aiolosmedia.com)

    OUTPUT: Return a single JSON object (EmailData).
    JSON Structure:
    {
      "subject": "string",
      "branding": {
        "companyName": "string",
        "primaryColor": "hex",
        "secondaryColor": "hex",
        "logoType": "text",
        "logoText": "string",
        "logoColor": "hex",
        "headerAlignment": "left"
        ... (and other branding fields)
      },
      "contentBlocks": [
        { "id": "1", "type": "text", "content": "Hi [Name],\\n\\nI was on your site and noticed...", "backgroundColor": "#FFFFFF" },
        { "id": "2", "type": "spacer", "height": 20, "backgroundColor": "#FFFFFF" },
        { "id": "3", "type": "text", "content": "...", "backgroundColor": "#FFFFFF" },
        { "id": "4", "type": "text", "content": "...\\n\\nBest,\\nAlbert Thompson\\nAiolos Media\\n[aiolosmedia.com](https://www.aiolosmedia.com)", "backgroundColor": "contrast_hex", "ctaText": "🚀 REQUEST A DETAILED PROPOSAL AND PRICING BREAKDOWN", "ctaUrl": "#", "ctaColor": "button_hex" }
      ]
    }
    
    ONLY return the JSON object.
  `;

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: crewPrompt,
    config: {
      responseMimeType: "application/json",
      tools: [{ googleSearch: {} }],
      safetySettings: SAFETY_SETTINGS,
    }
  });

  try {
    const text = response.text || '{}';
    return JSON.parse(text);
  } catch (error) {
    console.error("Crew Error:", error);
    throw new Error("The AI Crew encountered a data parsing error.");
  }
};

export const analyzeWebsiteAndGenerateContent = async (url: string): Promise<{branding: Partial<Branding>, suggestedCopy: string}> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const analysisResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze the business at: ${url}. Return a JSON object with companyName, primaryColor, secondaryColor, and suggestedCopy. Ensure suggestedCopy starts with "Hi" and ends with Albert Thompson's signature.`,
        config: {
            tools: [{ googleSearch: {} }],
            safetySettings: SAFETY_SETTINGS,
        },
    });

    try {
        const data = JSON.parse(analysisResponse.text || '{}');
        return {
            branding: {
                companyName: data.companyName,
                primaryColor: data.primaryColor,
                secondaryColor: data.secondaryColor,
            },
            suggestedCopy: data.suggestedCopy
        };
    } catch (e) {
        throw new Error("Quick analysis failed.");
    }
};

export const generateSubjectLine = async (prompt: string, url?: string): Promise<string[]> => {
  if (!process.env.API_KEY) throw new Error("API_KEY not set.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Generate 5 subject lines for: ${prompt}. Context: ${url || 'N/A'}. Return as JSON array of strings.`,
    config: { responseMimeType: "application/json" }
  });
  return JSON.parse(response.text || '[]');
};

export const generateBodyContent = async (prompt: string, url?: string): Promise<Partial<ContentBlock>[]> => {
  if (!process.env.API_KEY) throw new Error("API_KEY not set.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Generate email blocks for: ${prompt}. Context: ${url || 'N/A'}. Start first block with "Hi". All body blocks MUST have backgroundColor: "#FFFFFF". ONLY the last CTA block should have a background color. Append Albert Thompson's signature to the last block. Return as JSON array of blocks.`,
    config: { responseMimeType: "application/json" }
  });
  return JSON.parse(response.text || '[]');
};
