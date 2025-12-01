import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message, ModelType, GeminiConfig } from './types';
import { sendMessageStream, clearChatSession } from './services/geminiService';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { Sparkles, Trash2, Settings2, X } from 'lucide-react';

const DEFAULT_SYSTEM_INSTRUCTION = "You are João Mota IA, a helpful, knowledgeable, and polite AI assistant. Answer questions clearly and concisely.";

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelType>(ModelType.GEMINI_FLASH);
  
  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState<GeminiConfig>({
    temperature: 1.0,
    systemInstruction: DEFAULT_SYSTEM_INSTRUCTION
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = useCallback(async (text: string) => {
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const botMessageId = crypto.randomUUID();
    const botMessage: Message = {
      id: botMessageId,
      role: 'model',
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
    };

    setMessages((prev) => [...prev, botMessage]);

    try {
      let accumulatedText = '';
      await sendMessageStream(text, selectedModel, config, (chunk) => {
        accumulatedText += chunk;
        setMessages((prev) => 
          prev.map((msg) => 
            msg.id === botMessageId 
              ? { ...msg, content: accumulatedText } 
              : msg
          )
        );
      });

      setMessages((prev) => 
        prev.map((msg) => 
          msg.id === botMessageId 
            ? { ...msg, isStreaming: false } 
            : msg
        )
      );
    } catch (error) {
      console.error(error);
      setMessages((prev) => 
        prev.map((msg) => 
          msg.id === botMessageId 
            ? { ...msg, isStreaming: false, isError: true, content: "I encountered an error processing your request. Please try again." } 
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedModel, config]);

  const handleClearChat = () => {
    setMessages([]);
    clearChatSession();
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-200 font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="flex-none h-16 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-lg shadow-lg shadow-blue-900/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">João Mota IA</h1>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs text-slate-400 font-medium">Online</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
             <div className="hidden sm:flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
              <button
                onClick={() => setSelectedModel(ModelType.GEMINI_FLASH)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  selectedModel === ModelType.GEMINI_FLASH
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Flash
              </button>
              <button
                onClick={() => setSelectedModel(ModelType.GEMINI_PRO)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  selectedModel === ModelType.GEMINI_PRO
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Pro
              </button>
            </div>

            <button
              onClick={() => setShowSettings(true)}
              className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-900/20 rounded-lg transition-colors"
              title="Settings"
            >
              <Settings2 size={20} />
            </button>

            <button
              onClick={handleClearChat}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
              title="Clear Chat"
            >
              <Trash2 size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Settings2 size={18} />
                Configuration
              </h3>
              <button 
                onClick={() => setShowSettings(false)}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-6 overflow-y-auto">
              {/* System Instruction */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-300">
                  System Instruction
                </label>
                <p className="text-xs text-slate-500">
                  Define the AI's persona, behavior, and rules.
                </p>
                <textarea
                  value={config.systemInstruction}
                  onChange={(e) => setConfig(prev => ({ ...prev, systemInstruction: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-slate-200 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none resize-none h-32 leading-relaxed"
                  placeholder="e.g., You are a chaotic pirate..."
                />
              </div>

              {/* Temperature */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-300">
                    Temperature (Creativity)
                  </label>
                  <span className="text-xs font-mono bg-slate-800 px-2 py-1 rounded text-blue-400">
                    {config.temperature.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={config.temperature}
                  onChange={(e) => setConfig(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Precise</span>
                  <span>Balanced</span>
                  <span>Creative</span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-end">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium text-sm transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Area */}
      <main className="flex-1 overflow-hidden relative">
        <div className="h-full overflow-y-auto px-4 py-6 scroll-smooth">
          <div className="max-w-3xl mx-auto min-h-full flex flex-col">
            
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center opacity-0 animate-fadeIn" style={{ animationFillMode: 'forwards', animationDuration: '0.7s' }}>
                <div className="w-20 h-20 bg-slate-800 rounded-3xl flex items-center justify-center mb-6 shadow-2xl shadow-blue-900/10 rotate-3 transform transition-transform hover:rotate-6">
                  <Sparkles className="w-10 h-10 text-blue-500" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Welcome to João Mota IA</h2>
                <p className="text-slate-400 max-w-md mb-8">
                  Experience the power of João Mota IA. 
                  Customize your assistant in the settings.
                </p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                  {[
                    "Explain quantum computing simply",
                    "Write a Python script for web scraping",
                    "Analyze the latest trends in AI",
                    "Compose a haiku about space"
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => handleSendMessage(suggestion)}
                      className="p-3 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 rounded-xl text-sm text-slate-300 transition-all text-left group"
                    >
                      <span className="group-hover:text-blue-400 transition-colors">{suggestion}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-end">
                {messages.map((msg) => (
                  <ChatMessage key={msg.id} message={msg} />
                ))}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer / Input */}
      <footer className="flex-none px-4 py-4 bg-slate-900/90 backdrop-blur border-t border-slate-800">
        <ChatInput onSend={handleSendMessage} disabled={isLoading} />
      </footer>
    </div>
  );
};

export default App;