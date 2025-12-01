import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message, ModelType, GeminiConfig } from '../types';

let chatSession: Chat | null = null;
let currentModel: string | null = null;
let currentConfig: GeminiConfig | null = null;

export const initializeChat = (modelName: string, config: GeminiConfig) => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is missing.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  // Reset session if model changes, config changes, or not initialized
  const configChanged = !currentConfig || 
    currentConfig.systemInstruction !== config.systemInstruction ||
    currentConfig.temperature !== config.temperature;

  if (!chatSession || currentModel !== modelName || configChanged) {
    chatSession = ai.chats.create({
      model: modelName,
      config: {
        systemInstruction: config.systemInstruction,
        temperature: config.temperature,
      }
    });
    currentModel = modelName;
    currentConfig = { ...config };
  }
  
  return chatSession;
};

export const sendMessageStream = async (
  text: string, 
  modelName: string,
  config: GeminiConfig,
  onChunk: (text: string) => void
): Promise<string> => {
  try {
    const chat = initializeChat(modelName, config);
    
    const result = await chat.sendMessageStream({ message: text });
    
    let fullResponse = "";
    
    for await (const chunk of result) {
      const c = chunk as GenerateContentResponse;
      const chunkText = c.text;
      if (chunkText) {
        fullResponse += chunkText;
        onChunk(chunkText);
      }
    }
    
    return fullResponse;
  } catch (error) {
    console.error("Error sending message to Gemini:", error);
    throw error;
  }
};

export const clearChatSession = () => {
  chatSession = null;
  currentModel = null;
  currentConfig = null;
};