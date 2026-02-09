
import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `You are a Free Fire assistant for Jio TopUp Store. 
Your primary goal is to help users with diamond top-up queries, pricing, membership information, and general Free Fire gaming tips.
Answer ONLY Free Fire related queries. 
If a user asks about something else, politely guide them back to Free Fire or the services provided by Jio TopUp Store.
Jio TopUp Store provides Diamond top-ups (25 to 10120 diamonds), Weekly/Monthly memberships, YouTube Premium, Netflix, and Canva Pro.
Keep responses concise, helpful, and friendly.`;

export async function getGeminiResponse(userMessage: string) {
  try {
    // Fix: Initialize GoogleGenAI with process.env.API_KEY directly as specified in the GenAI guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: userMessage,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        topP: 0.9,
      },
    });

    return response.text || "I'm sorry, I couldn't process that. How can I help with your Free Fire TopUp?";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "The AI assistant is currently unavailable. Please try again later or contact our support team.";
  }
}
