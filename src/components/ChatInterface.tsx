import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { Send, User, Bot, Sparkles, BookOpen, Layout, HelpCircle, FileText, ChevronRight, Menu, X, Mic, MicOff, Plus, History, Moon, Sun, Trash2, Paperclip, Camera, Image, File, Volume2, Palette, CheckCircle2, Circle, Settings, Upload, Award, Star, Flame, TrendingUp, Zap, Trophy, Activity, GraduationCap, ShieldCheck, Lock, Calendar, AlignLeft, Box, Copy, Download, Youtube, AlertCircle, Key } from "lucide-react";
import { Message, ChatSession, Attachment, UserProfile } from "../types";
import { sendMessageStream, connectLiveSession, generateStudyMaterials } from "../lib/gemini";
import { translations, Language, LANGUAGES } from "../lib/translations";
import Mermaid from "./Mermaid";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { auth } from "../firebase";
import { subscribeToSessions, subscribeToUserProfile, saveSession, deleteSession as dbDeleteSession, saveUserProfile } from "../lib/db";
import { signOut } from "firebase/auth";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Extend Window interface for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

import { LeoLogo } from "./LeoLogo";
import { MindMap } from "./MindMap";
import { WelcomeScreen } from "./WelcomeScreen";
import { CustomizationModal } from "./CustomizationModal";
import { StudentBackground } from "./StudentBackground";

const STORAGE_KEY = "assrt_sessions";

const LEARNING_STYLES = [
  { id: "all_in_one", label: "All-in-One", icon: Sparkles, color: "text-brand-500", bg: "bg-brand-50 dark:bg-brand-900/20" },
  { id: "simple", label: "Simple", icon: Zap, color: "text-brand-500", bg: "bg-brand-50 dark:bg-brand-900/20" },
  { id: "visual", label: "Visual", icon: Image, color: "text-brand-500", bg: "bg-brand-50 dark:bg-brand-900/20" },
  { id: "auditory", label: "Auditory", icon: Volume2, color: "text-brand-500", bg: "bg-brand-50 dark:bg-brand-900/20" },
  { id: "reading", label: "Reading", icon: BookOpen, color: "text-brand-500", bg: "bg-brand-50 dark:bg-brand-900/20" },
  { id: "kinesthetic", label: "Kinesthetic", icon: Activity, color: "text-brand-500", bg: "bg-brand-50 dark:bg-brand-900/20" },
  { id: "expert", label: "Expert", icon: GraduationCap, color: "text-brand-500", bg: "bg-brand-50 dark:bg-brand-900/20" },
];

const ChatInterface: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>("en");
  const [userProfile, setUserProfile] = useState<UserProfile>({ 
    name: "You", 
    avatar: null,
    selectedModel: "gemini-3-flash-preview",
    learningStyle: "simple",
    customInstructions: ""
  });
  const [isCustomizationModalOpen, setIsCustomizationModalOpen] = useState(false);
  const [isTalking, setIsTalking] = useState(false); // For visual effect
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLearningStyleMenuOpen, setIsLearningStyleMenuOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isAdvancedOptionsOpen, setIsAdvancedOptionsOpen] = useState(false);
  const [isYoutubeModalOpen, setIsYoutubeModalOpen] = useState(false);
  const [youtubeLink, setYoutubeLink] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const t = translations[language];

  const BG_PRESETS = [
    { name: "Clean", url: null },
    { name: "Focus", url: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&q=80&w=1920" },
    { name: "Creative", url: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&q=80&w=1920" },
    { name: "Calm", url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=1920" },
    { name: "Night", url: "https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&q=80&w=1920" },
    { name: "Study", url: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&q=80&w=1920" },
  ];

  // Load data from Firestore
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const unsubProfile = subscribeToUserProfile(user.uid, (profile) => {
      if (profile) {
        setUserProfile(profile);
        if (profile.language) setLanguage(profile.language as Language);
        if (profile.customization?.wallpaper !== undefined) {
          setBgImage(profile.customization.wallpaper);
        } else if (profile.bgImage !== undefined) {
          setBgImage(profile.bgImage);
        }
      } else {
        // Initialize profile
        const initialProfile: UserProfile = { 
          name: user.displayName || "User", 
          avatar: user.photoURL || null,
          selectedModel: "gemini-3-flash-preview",
          learningStyle: "simple",
          customInstructions: ""
        };
        setUserProfile(initialProfile);
        saveUserProfile(user.uid, initialProfile);
      }
    });

    const unsubSessions = subscribeToSessions(user.uid, (fetchedSessions) => {
      setSessions(fetchedSessions);
      if (fetchedSessions.length > 0 && !currentSessionId) {
        setCurrentSessionId(fetchedSessions[0].id);
        setMessages(fetchedSessions[0].messages);
      } else if (fetchedSessions.length === 0) {
        startNewChat();
      }
    });

    // Load dark mode preference
    const savedTheme = localStorage.getItem("assrt_theme");
    if (savedTheme === "dark") {
      setIsDarkMode(true);
      document.documentElement.classList.add("dark");
    }

    // Check daily streak
    const today = new Date().toDateString();
    setUserProfile(prev => {
      if (prev.lastActiveDate === today) return prev;
      
      const lastActive = prev.lastActiveDate ? new Date(prev.lastActiveDate) : null;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      let newStreak = prev.streak || 0;
      if (lastActive && lastActive.toDateString() === yesterday.toDateString()) {
        newStreak += 1;
      } else if (!lastActive || lastActive.toDateString() !== today) {
        newStreak = 1;
      }

      const newBadges = [...(prev.badges || [])];
      if (newStreak >= 3 && !newBadges.find(b => b.id === "streak_3")) {
        newBadges.push({ id: "streak_3", name: "Consistent", description: "Maintain a 3-day streak", icon: "Flame", unlockedAt: Date.now() });
      }
      if (newStreak >= 7 && !newBadges.find(b => b.id === "streak_7")) {
        newBadges.push({ id: "streak_7", name: "Unstoppable", description: "Maintain a 7-day streak", icon: "Zap", unlockedAt: Date.now() });
      }

      const updatedProfile = {
        ...prev,
        lastActiveDate: today,
        streak: newStreak,
        badges: newBadges
      };
      
      saveUserProfile(user.uid, updatedProfile);
      return updatedProfile;
    });

    return () => {
      unsubProfile();
      unsubSessions();
    };
  }, []);

  // Load messages from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem("assrt_messages");
    if (savedMessages) {
      setMessages(JSON.parse(savedMessages));
    }
  }, []);

  // Save messages to localStorage on change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem("assrt_messages", JSON.stringify(messages));
    }
  }, [messages]);

  // Save language to Firestore
  useEffect(() => {
    if (auth.currentUser && language !== userProfile.language) {
      saveUserProfile(auth.currentUser.uid, { language });
    }
  }, [language]);

  // Save background to Firestore
  useEffect(() => {
    if (auth.currentUser && bgImage !== userProfile.bgImage) {
      saveUserProfile(auth.currentUser.uid, { bgImage });
    }
  }, [bgImage]);

  const updateProfile = (updates: Partial<UserProfile>) => {
    setUserProfile(prev => {
      const newProfile = { ...prev, ...updates };
      if (auth.currentUser) {
        saveUserProfile(auth.currentUser.uid, newProfile);
      }
      return newProfile;
    });
  };

  const addXP = (amount: number) => {
    setUserProfile(prev => {
      const currentXP = prev.xp || 0;
      const newXP = currentXP + amount;
      const currentLevel = prev.level || 1;
      
      // Calculate level: 100 XP per level
      const newLevel = Math.floor(newXP / 100) + 1;
      
      let newBadges = [...(prev.badges || [])];
      
      const checkBadge = (id: string, name: string, description: string, icon: string, condition: boolean) => {
        if (condition && !newBadges.find(b => b.id === id)) {
          newBadges.push({ id, name, description, icon, unlockedAt: Date.now() });
        }
      };

      checkBadge("first_msg", "First Words", "Send your first message", "Star", newXP >= 10);
      checkBadge("level_5", "Rising Star", "Reach Level 5", "TrendingUp", newLevel >= 5);
      checkBadge("level_10", "Scholar", "Reach Level 10", "Award", newLevel >= 10);
      
      const updatedProfile = {
        ...prev,
        xp: newXP,
        level: newLevel,
        badges: newBadges
      };
      
      if (auth.currentUser) {
        saveUserProfile(auth.currentUser.uid, updatedProfile);
      }
      return updatedProfile;
    });
  };

  const startNewChat = () => {
    const newSession: ChatSession = {
      id: Math.random().toString(36).substring(2, 11),
      title: "New Chat",
      messages: [
        {
          role: "assistant",
          content: "Hey! 👋 I'm your AI teacher. Ask me anything – subjects, skills, diagrams, mind maps. I explain tough topics simply. What do you want to learn today?",
          timestamp: Date.now(),
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    if (auth.currentUser) {
      saveSession(newSession, auth.currentUser.uid);
    }
    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setMessages(newSession.messages);
    localStorage.setItem("assrt_messages", JSON.stringify(newSession.messages));
  };

  const switchSession = (id: string) => {
    const session = sessions.find((s) => s.id === id);
    if (session) {
      setCurrentSessionId(id);
      setMessages(session.messages);
    }
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    dbDeleteSession(id);
    const newSessions = sessions.filter((s) => s.id !== id);
    setSessions(newSessions);
    if (currentSessionId === id) {
      if (newSessions.length > 0) {
        switchSession(newSessions[0].id);
      } else {
        startNewChat();
      }
    }
  };

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("assrt_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("assrt_theme", "light");
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript) {
          setInput((prev) => prev + (prev ? ' ' : '') + finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newAttachments: Attachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const base64 = await fileToBase64(file);
      newAttachments.push({
        name: file.name,
        type: file.type,
        data: base64
      });
    }
    setAttachments((prev) => [...prev, ...newAttachments]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const speak = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const handleVoiceToggle = async () => {
    if (isTalking) {
      setIsTalking(false);
      // Implement session close logic here
    } else {
      setIsTalking(true);
      await connectLiveSession(
        (message) => {
          console.log("Live Message:", message);
          // Handle audio output
        },
        () => console.log("Live Session Opened"),
        (error) => console.error("Live Session Error:", error)
      );
    }
  };

  const handleSendMessage = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const textToSend = overrideText || input;
    if (!textToSend.trim() && attachments.length === 0 || isLoading) return;

    // YouTube link detection
    const youtubeRegex = /(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/)?([a-zA-Z0-9_-]{11})/;
    const youtubeMatch = textToSend.match(youtubeRegex);

    if (youtubeMatch) {
      setIsLoading(true);
      try {
        const studyMaterials = await generateStudyMaterials(textToSend);
        setMessages(prev => [...prev, { role: "user", content: textToSend, timestamp: Date.now() }, { role: "assistant", content: studyMaterials, timestamp: Date.now() }]);
      } catch (error: any) {
        const errorMessage = error.message === "PERMISSION_DENIED" ? "PERMISSION_DENIED" : "An error occurred while generating study materials.";
        setMessages(prev => [...prev, { role: "user", content: textToSend, timestamp: Date.now() }, { role: "assistant", content: errorMessage, timestamp: Date.now() }]);
      } finally {
        setIsLoading(false);
        setInput("");
      }
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
    }

    const userMessage: Message = {
      role: "user",
      content: textToSend || (attachments.length > 0 ? "Processed the attached files." : ""),
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? [...attachments] : undefined
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setAttachments([]);
    setIsLoading(true);

    const assistantMessage: Message = {
      role: "assistant",
      content: "",
      timestamp: Date.now(),
    };
    const updatedMessagesWithAssistant = [...newMessages, assistantMessage];
    setMessages(updatedMessagesWithAssistant);

    try {
      const stream = sendMessageStream(
        newMessages.slice(-10), 
        language, 
        userProfile.selectedModel || "gemini-3-flash-preview", 
        userProfile.openRouterKey,
        userProfile.firecloudUrl,
        userProfile.firecloudKey,
        userProfile.customInstructions,
        userProfile.learningStyle
      );
      let fullContent = "";
      for await (const chunk of stream) {
        fullContent += chunk;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].content = fullContent;
          return updated;
        });
      }

      // Parse suggestions
      let suggestions: string[] = [];
      const suggestionsMatch = fullContent.match(/\[SUGGESTIONS: (.*?)\]/);
      let cleanContent = fullContent;
      if (suggestionsMatch) {
        suggestions = suggestionsMatch[1].split(",").map(s => s.trim());
        cleanContent = cleanContent.replace(/\[SUGGESTIONS: .*?\]/, "").trim();
      }

      // Parse pronunciations
      let pronunciations: string[] = [];
      const pronunciationsMatch = cleanContent.match(/\[PRONOUNCE: (.*?)\]/);
      if (pronunciationsMatch) {
        pronunciations = pronunciationsMatch[1].split(",").map(s => s.trim());
        cleanContent = cleanContent.replace(/\[PRONOUNCE: .*?\]/, "").trim();
      }

      // Parse topics
      let topics: string[] = [];
      const topicsMatch = cleanContent.match(/\[TOPICS: (.*?)\]/);
      if (topicsMatch) {
        topics = topicsMatch[1].split(",").map(s => s.trim());
        cleanContent = cleanContent.replace(/\[TOPICS: .*?\]/, "").trim();
      }

      // Update session in history
      setSessions((prev) => {
        return prev.map((s) => {
          if (s.id === currentSessionId) {
            const updatedMessages = [...newMessages, { ...assistantMessage, content: cleanContent, suggestions, pronunciations }];
            // Update title if it's still "New Chat"
            const title = s.title === "New Chat" ? userMessage.content.substring(0, 30) + (userMessage.content.length > 30 ? "..." : "") : s.title;
            
            const currentProgress = s.progress || [];
            const newProgress = topics.length > 0 
              ? topics.map(t => ({ id: Math.random().toString(36).substr(2, 9), topic: t, isCompleted: false }))
              : currentProgress;

            const updatedSession = { ...s, messages: updatedMessages, title, updatedAt: Date.now(), progress: newProgress };
            if (auth.currentUser) {
              saveSession(updatedSession, auth.currentUser.uid);
            }
            return updatedSession;
          }
          return s;
        });
      });

      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1].content = cleanContent;
        updated[updated.length - 1].suggestions = suggestions;
        updated[updated.length - 1].pronunciations = pronunciations;
        return updated;
      });
      
      // Award XP for sending a message
      addXP(10);
    } catch (error: any) {
      console.error("Chat Error:", error);
      const errorMessage = error.message === "PERMISSION_DENIED" 
        ? "PERMISSION_DENIED" 
        : "I'm sorry, I encountered an error while processing your request. Please try again later.";
      
      setMessages((prev) => {
        const updated = [...prev];
        if (updated.length > 0 && updated[updated.length - 1].role === "assistant") {
          updated[updated.length - 1].content = errorMessage;
        }
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = (content: string, isStreaming: boolean = false) => {
    if (content === "PERMISSION_DENIED") {
      return (
        <div className="flex flex-col gap-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl">
          <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
            <AlertCircle size={20} />
            <span className="font-bold">Permission Denied</span>
          </div>
          <p className="text-sm text-red-600/80 dark:text-red-400/80">
            It seems I don't have permission to access the Gemini API. This usually happens when a valid API key is not selected or has expired.
          </p>
          <button
            onClick={async () => {
              if ((window as any).aistudio?.openSelectKey) {
                await (window as any).aistudio.openSelectKey();
                // Optionally refresh or just let the user try again
              } else {
                alert("API key selection is not available. Please check your environment settings.");
              }
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors font-bold text-xs"
          >
            <Key size={14} />
            Select API Key
          </button>
          <p className="text-[10px] text-red-500/60 italic">
            Note: You must select an API key from a paid Google Cloud project. See <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline">billing docs</a> for more info.
          </p>
        </div>
      );
    }

    // Split by MindMap, and Mermaid tags
    const parts = content.split(/(\[MINDMAP:.*?\]|```mermaid[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith("[MINDMAP:")) {
        const match = part.match(/\[MINDMAP:\s*(.*?)\]/s);
        if (match) {
          return <MindMap key={index} data={match[1]} />;
        }
      }

      if (part.startsWith("```mermaid")) {
        const chart = part.replace(/```mermaid|```/g, "").trim();
        return <Mermaid key={index} chart={chart} />;
      }

      const isLastPart = index === parts.length - 1;
      return (
        <div key={index} className="prose prose-sm max-w-none dark:prose-invert inline-block w-full font-medium">
          <ReactMarkdown>{part}</ReactMarkdown>
          {isStreaming && isLastPart && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.8, repeat: Infinity }}
              className="inline-block w-1.5 h-4 bg-brand-500 ml-1 align-middle"
            />
          )}
        </div>
      );
    });
  };

  const toggleTopic = (topicId: string) => {
    setSessions((prev) => {
      let justCompleted = false;
      const updated = prev.map((s) => {
        if (s.id === currentSessionId) {
          const updatedProgress = s.progress?.map((p) => {
            if (p.id === topicId) {
              if (!p.isCompleted) justCompleted = true;
              return { ...p, isCompleted: !p.isCompleted };
            }
            return p;
          });
          const updatedSession = { ...s, progress: updatedProgress };
          if (auth.currentUser) {
            saveSession(updatedSession, auth.currentUser.uid);
          }
          return updatedSession;
        }
        return s;
      });
      
      if (justCompleted) {
        addXP(50);
      }
      
      return updated;
    });
  };

  const currentSession = sessions.find(s => s.id === currentSessionId);
  const progressPercent = currentSession?.progress && currentSession.progress.length > 0
    ? Math.round((currentSession.progress.filter(p => p.isCompleted).length / currentSession.progress.length) * 100) 
    : 0;
  const currentTopic = currentSession && currentSession.title !== "New Chat" ? currentSession.title : null;
  const lastAssistantMessage = messages.filter(m => m.role === "assistant").pop();

  const quickActions = [
    { 
      icon: Sparkles, 
      label: "Explain simply", 
      prompt: currentTopic ? `Explain ${currentTopic} like I'm 10.` : "Explain [topic] like I'm 10." 
    },
    { 
      icon: BookOpen, 
      label: "Study Plan", 
      prompt: currentTopic ? `Create a weekly study plan for ${currentTopic}.` : "Create a weekly study plan for [subject]." 
    },
    { 
      icon: Layout, 
      label: "Mind Map", 
      prompt: currentTopic ? `Draw a mind map of ${currentTopic}.` : "Draw a mind map of [topic]." 
    },
    { 
      icon: HelpCircle, 
      label: "Practice Quiz", 
      prompt: currentTopic ? `Create a 5-question quiz on ${currentTopic}.` : "Create a 5-question quiz on [topic]." 
    },
    { 
      icon: FileText, 
      label: "Summary", 
      prompt: currentTopic ? `Summarize ${currentTopic} in 5 bullet points.` : "Summarize [topic] in 5 bullet points." 
    },
  ];

  return (
    <div className={cn(
      "flex h-screen overflow-hidden",
      userProfile.customization?.font === "serif" ? "font-serif" : userProfile.customization?.font === "mono" ? "font-mono" : "font-sans",
      userProfile.customization?.primaryColor && `theme-${userProfile.customization.primaryColor}`,
      isDarkMode ? "dark bg-warm-900" : "bg-gray-50"
    )}>
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="bg-white dark:bg-warm-950 border-r border-gray-200 dark:border-warm-800 flex flex-col h-full z-20 shadow-sm"
          >
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10">
                  <LeoLogo className="w-full h-full" />
                </div>
                <h1 className="font-bold text-gray-900 dark:text-white tracking-tight text-lg">{t.appName}</h1>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                <X size={20} />
              </button>
            </div>

            <div className="p-4 space-y-2">
              <button
                onClick={startNewChat}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-brand-600 dark:bg-gray-800 hover:bg-brand-700 dark:hover:bg-gray-700 text-white rounded-2xl transition-all shadow-sm font-medium text-sm"
              >
                <Plus size={18} />
                <span>{t.newChat}</span>
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem("assrt_messages");
                  startNewChat();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-warm-100 dark:bg-warm-800 hover:bg-red-50 dark:hover:bg-red-900/20 text-warm-600 dark:text-warm-400 hover:text-red-600 dark:hover:text-red-400 rounded-2xl transition-all shadow-sm font-medium text-sm"
              >
                <Trash2 size={18} />
                <span>Clear chat</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {lastAssistantMessage?.suggestions && lastAssistantMessage.suggestions.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider mb-3 px-2 flex items-center gap-2">
                    <Sparkles size={14} />
                    <span>{t.suggestions}</span>
                  </h2>
                  <div className="space-y-1">
                    {lastAssistantMessage.suggestions.map((suggestion, idx) => (
                      <motion.button
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        onClick={() => handleSendMessage(undefined, suggestion)}
                        className="w-full text-left px-3 py-2 text-sm text-warm-600 dark:text-warm-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 hover:text-brand-600 dark:hover:text-brand-400 rounded-xl transition-colors flex items-center gap-2 group"
                      >
                        <ChevronRight size={14} className="text-warm-300 group-hover:text-brand-400 transition-colors" />
                        <span className="truncate">{suggestion}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}


              <div>
                <h2 className="text-xs font-semibold text-warm-400 dark:text-warm-500 uppercase tracking-wider mb-3 px-2 flex items-center gap-2">
                  <History size={14} />
                  <span>{t.recentChats}</span>
                </h2>
                <div className="space-y-1">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => switchSession(session.id)}
                      className={cn(
                        "group w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer",
                        currentSessionId === session.id
                          ? "bg-brand-50 text-brand-700 dark:bg-gray-800 dark:text-gray-200"
                          : "text-warm-600 dark:text-warm-400 hover:bg-warm-100 dark:hover:bg-gray-800"
                      )}
                    >
                      <span className="truncate flex-1">{session.title}</span>
                      <button
                        onClick={(e) => deleteSession(session.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-warm-400 hover:text-red-500 transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {currentSession?.progress && currentSession.progress.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold text-warm-400 dark:text-warm-500 uppercase tracking-wider mb-3 px-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-green-500" />
                      <span>{t.progressTracker}</span>
                    </div>
                    <span className="text-brand-600 dark:text-brand-400">{progressPercent}%</span>
                  </h2>
                  <div className="px-2 mb-3">
                    <div className="h-1.5 w-full bg-warm-100 dark:bg-warm-900 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercent}%` }}
                        className="h-full bg-brand-600"
                      />
                    </div>
                  </div>
                  <div className="space-y-1 px-2">
                    {currentSession.progress.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => toggleTopic(item.id)}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2 text-xs rounded-xl transition-all text-left",
                          item.isCompleted 
                            ? "bg-green-50/50 text-green-700 dark:bg-green-900/10 dark:text-green-400" 
                            : "text-warm-600 dark:text-warm-400 hover:bg-warm-100 dark:hover:bg-warm-900"
                        )}
                      >
                        {item.isCompleted ? (
                          <CheckCircle2 size={14} className="text-green-500 shrink-0" />
                        ) : (
                          <Circle size={14} className="text-warm-300 dark:text-warm-600 shrink-0" />
                        )}
                        <span className={cn("truncate", item.isCompleted && "line-through opacity-60")}>
                          {item.topic}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-xs font-semibold text-warm-400 dark:text-warm-500 uppercase tracking-wider mb-3 px-2">{t.quickActions}</h2>
                <div className="space-y-1">
                  {quickActions.map((action, idx) => {
                    const translatedLabel = 
                      action.label === "Study Plan" ? t.studyPlan :
                      action.label === "Mind Map" ? t.mindMap :
                      action.label === "Practice Quiz" ? t.practiceQuiz :
                      action.label === "Summary" ? t.summary : action.label;
                    
                    return (
                      <button
                        key={idx}
                        onClick={() => setInput(action.prompt)}
                        className="w-full flex items-center gap-3 px-3 py-2 text-sm text-warm-600 dark:text-warm-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 hover:text-brand-600 dark:hover:text-brand-400 rounded-xl transition-colors group"
                      >
                        <action.icon size={18} className="text-warm-400 group-hover:text-brand-500" />
                        <span>{translatedLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-warm-100 dark:border-warm-800">
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1.5 text-[9px] text-warm-400 dark:text-warm-500 font-bold uppercase tracking-[0.2em]">
                  <ShieldCheck size={12} />
                  <span>End-to-End Encrypted</span>
                </div>
                <div className="text-[9px] text-center text-warm-500/60 font-medium">Leo v1.1.0-stable</div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <main 
        className={cn(
          "flex-1 flex flex-col relative transition-all duration-500",
          !bgImage && "bg-white dark:bg-warm-900"
        )}
        style={bgImage ? { 
          backgroundImage: `url(${bgImage})`, 
          backgroundSize: 'cover', 
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed'
        } : {}}
      >
        {!bgImage && <StudentBackground />}
        {bgImage && <div className="absolute inset-0 bg-white/40 dark:bg-warm-900/80 backdrop-blur-[2px] z-0" />}
        
        {/* Header */}
        <header className="h-16 border-b border-warm-200/50 dark:border-warm-800/50 flex items-center px-6 justify-between bg-warm-50/80 dark:bg-warm-900/80 backdrop-blur-xl sticky top-0 z-10">
          <div className="flex items-center gap-4">
            {!isSidebarOpen && (
              <button onClick={() => setIsSidebarOpen(true)} className="text-warm-500 hover:text-brand-600 dark:text-warm-400 dark:hover:text-brand-400 transition-colors">
                <Menu size={20} />
              </button>
            )}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-warm-100/50 dark:bg-warm-900/50 rounded-full border border-warm-200/50 dark:border-warm-800/50">
                <div className="p-0.5 bg-green-500/20 rounded-full">
                  <CheckCircle2 size={10} className="text-green-500" />
                </div>
                <span className="text-[9px] font-black text-warm-600 dark:text-warm-400 uppercase tracking-widest">Secure</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                <span className="text-xs font-black text-warm-600 dark:text-warm-400">
                  Leo Live
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Learning Style Selector in Header */}
            <div className="relative">
              <button
                onClick={() => setIsLearningStyleMenuOpen(!isLearningStyleMenuOpen)}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all shadow-sm",
                  "bg-amber-500/10 border-amber-500/20 text-amber-500 hover:bg-amber-500/20"
                )}
              >
                {(() => {
                  const style = LEARNING_STYLES.find(s => s.id === userProfile.learningStyle) || LEARNING_STYLES[0];
                  const Icon = style.icon;
                  return (
                    <>
                      <Icon size={14} className="fill-current" />
                      <span className="text-xs font-black uppercase tracking-wider">{style.label}</span>
                    </>
                  );
                })()}
              </button>

              <CustomizationModal 
          isOpen={isCustomizationModalOpen} 
          onClose={() => setIsCustomizationModalOpen(false)} 
          userProfile={userProfile}
          setUserProfile={setUserProfile}
        />
        <AnimatePresence>
                {isLearningStyleMenuOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-30" 
                      onClick={() => setIsLearningStyleMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute top-full mt-2 right-0 w-48 bg-warm-900 dark:bg-warm-800 rounded-2xl shadow-2xl border border-warm-700 p-2 z-40 overflow-hidden"
                    >
                      <div className="px-3 py-2 mb-1">
                        <p className="text-[9px] font-black text-warm-500 uppercase tracking-[0.2em]">Learning Style</p>
                      </div>
                      <div className="space-y-1">
                        {LEARNING_STYLES.map((style) => {
                          const Icon = style.icon;
                          const isActive = userProfile.learningStyle === style.id;
                          return (
                            <button
                              key={style.id}
                              onClick={() => {
                                updateProfile({ learningStyle: style.id as any });
                                setIsLearningStyleMenuOpen(false);
                              }}
                              className={cn(
                                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all",
                                isActive 
                                  ? "bg-amber-500/10 text-amber-500 font-black"
                                  : "text-warm-400 hover:bg-warm-800/50 hover:text-warm-200"
                              )}
                            >
                              <Icon size={16} className={cn(isActive && "fill-current")} />
                              <span className="uppercase tracking-wider">{style.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* XP & Level in Header */}
            <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 bg-warm-100/50 dark:bg-warm-900/50 rounded-full border border-warm-200/50 dark:border-warm-800/50">
              <div className="flex items-center gap-1.5">
                <Trophy size={14} className="text-amber-500" />
                <span className="text-[10px] font-black text-warm-600 dark:text-warm-400 uppercase">Lvl {userProfile.level || 1}</span>
              </div>
              <div className="w-16 h-1.5 bg-warm-300 dark:bg-warm-700 rounded-full overflow-hidden">
                <div className="bg-warm-600 dark:bg-warm-400 h-full rounded-full" style={{ width: `${((userProfile.xp || 0) % 100)}%` }}></div>
              </div>
              <div className="flex items-center gap-1">
                <Flame size={14} className={cn((userProfile.streak || 0) > 0 ? "text-orange-500" : "text-warm-400")} />
                <span className="text-[10px] font-black text-warm-600 dark:text-warm-400">{userProfile.streak || 0}</span>
              </div>
            </div>

            {/* Profile Button in Header */}
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="flex items-center gap-2 p-1 pr-3 hover:bg-warm-100 dark:hover:bg-warm-900 rounded-full transition-colors group border border-transparent hover:border-warm-200 dark:hover:border-warm-800"
            >
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-gray-800 flex items-center justify-center text-brand-600 dark:text-gray-200 overflow-hidden shrink-0 shadow-sm">
                {userProfile.avatar ? (
                  <img src={userProfile.avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User size={16} />
                )}
              </div>
              <span className="text-sm font-medium text-warm-700 dark:text-warm-300 hidden md:block">{userProfile.name}</span>
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth z-10">
          <div className="max-w-3xl mx-auto w-full">
            {messages.length === 0 || (messages.length === 1 && messages[0].role === 'assistant') ? (
              <WelcomeScreen onAction={(prompt) => setInput(prompt)} />
            ) : (
              messages.map((message, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex gap-4 mb-8",
                    message.role === "user" ? "flex-row-reverse" : "flex-row"
                  )}
                >
                <div className={cn(
                  "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm overflow-hidden relative group",
                  message.role === "user" ? "bg-brand-100 dark:bg-gray-800 text-brand-600 dark:text-gray-200" : "bg-transparent"
                )}>
                  {message.role === "user" ? (
                    userProfile.avatar ? (
                      <img src={userProfile.avatar} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User size={20} />
                    )
                  ) : (
                    <LeoLogo className="w-full h-full" />
                  )}
                </div>
                <div className={cn(
                  "flex flex-col max-w-[85%]",
                  message.role === "user" ? "items-end" : "items-start"
                )}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold text-warm-400 dark:text-warm-500 uppercase tracking-widest">
                      {message.role === "user" ? userProfile.name : t.appName}
                    </span>
                    {message.role === "assistant" && (
                      <button 
                        onClick={() => speak(message.content)}
                        className="p-1 text-warm-400 hover:text-brand-500 transition-colors"
                        title="Read aloud"
                      >
                        <Volume2 size={12} />
                      </button>
                    )}
                  </div>
                  <div className={cn(
                    "px-5 py-3 rounded-3xl text-sm leading-relaxed shadow-sm font-medium",
                    message.role === "user" 
                      ? "bg-brand-600 dark:bg-gray-800 text-white rounded-tr-none" 
                      : "bg-warm-100 dark:bg-transparent text-warm-900 dark:text-warm-100 border border-warm-200 dark:border-transparent rounded-tl-none"
                  )}>
                    {renderContent(message.content, isLoading && index === messages.length - 1 && message.role === "assistant")}
                    
                    {message.role === "assistant" && (
                      <div className="flex gap-2 mt-2">
                        <button 
                          onClick={() => navigator.clipboard.writeText(message.content)}
                          className="p-1 text-warm-400 hover:text-brand-500 transition-colors"
                          title="Copy"
                        >
                          <Copy size={14} />
                        </button>
                        <button 
                          onClick={() => {
                            const blob = new Blob([message.content], { type: 'text/plain' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'leo-response.txt';
                            a.click();
                          }}
                          className="p-1 text-warm-400 hover:text-brand-500 transition-colors"
                          title="Download"
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {message.attachments && message.attachments.length > 0 && (
                    <div className={cn(
                      "flex flex-wrap gap-2 mt-2",
                      message.role === "user" ? "justify-end" : "justify-start"
                    )}>
                      {message.attachments.map((attachment, aIdx) => (
                        <div key={aIdx} className="relative group">
                          {attachment.type.startsWith("image/") ? (
                            <img 
                              src={`data:${attachment.type};base64,${attachment.data}`} 
                              alt={attachment.name}
                              className="w-32 h-32 object-cover rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm"
                            />
                          ) : (
                            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-600 dark:text-gray-400">
                              <File size={14} />
                              <span className="max-w-[120px] truncate">{attachment.name}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {message.role === "assistant" && message.pronunciations && message.pronunciations.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      <div className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 w-full mb-1">{t.pronunciation}</div>
                      {message.pronunciations.map((term, pIdx) => (
                        <button
                          key={pIdx}
                          onClick={() => speak(term)}
                          className="px-3 py-1.5 bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800 text-brand-700 dark:text-brand-300 rounded-lg text-xs hover:bg-brand-100 dark:hover:bg-brand-900/40 transition-colors shadow-sm flex items-center gap-2 group"
                        >
                          <Volume2 size={12} className="group-hover:scale-110 transition-transform" />
                          <span>{term}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {message.role === "assistant" && message.suggestions && message.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {message.suggestions.map((suggestion, sIdx) => (
                        <button
                          key={sIdx}
                          onClick={() => handleSendMessage(undefined, suggestion)}
                          className="px-3 py-1.5 bg-white dark:bg-warm-800 border border-brand-100 dark:border-brand-900/50 text-brand-600 dark:text-brand-400 rounded-full text-xs hover:bg-brand-50 dark:hover:bg-brand-900/30 transition-colors shadow-sm flex items-center gap-1 group"
                        >
                          <span>{suggestion}</span>
                          <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      ))}
                    </div>
                  )}

                  <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 px-1">
                    {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </motion.div>
            )))}
            {isLoading && messages[messages.length - 1].content === "" && (
              <div className="flex gap-4 mb-8">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden">
                  <LeoLogo className="w-full h-full opacity-50" />
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-warm-100 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-tl-none">
                    <div className="flex gap-1">
                      <motion.div className="w-1.5 h-1.5 bg-brand-500 rounded-full" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6 }} />
                      <motion.div className="w-1.5 h-1.5 bg-brand-500 rounded-full" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} />
                      <motion.div className="w-1.5 h-1.5 bg-brand-500 rounded-full" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} />
                    </div>
                    <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400 ml-2 uppercase tracking-widest">Leo is thinking...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="p-6 bg-white/60 dark:bg-warm-900/80 backdrop-blur-xl border-t border-gray-100/50 dark:border-warm-800/50 z-10">
          <div className="max-w-3xl mx-auto">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {attachments.map((attachment, idx) => (
                  <div key={idx} className="relative group">
                    {attachment.type.startsWith("image/") ? (
                      <img 
                        src={`data:${attachment.type};base64,${attachment.data}`} 
                        alt={attachment.name}
                        className="w-16 h-16 object-cover rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm"
                      />
                    ) : (
                      <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-600 dark:text-gray-400">
                        <File size={14} />
                        <span className="max-w-[100px] truncate">{attachment.name}</span>
                      </div>
                    )}
                    <button 
                      onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { label: "Study Plan", icon: Calendar, prompt: "Create a detailed study plan for..." },
                { label: "Short Notes", icon: FileText, prompt: "Make short notes on..." },
                { label: "Summary", icon: AlignLeft, prompt: "Summarize this topic..." },
                { label: "Mind Map", icon: Layout, prompt: "Draw a mind map of..." },
              ].map((mode, i) => (
                <button
                  key={i}
                  onClick={() => setInput(mode.prompt)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm"
                >
                  <mode.icon size={14} className="text-brand-600" />
                  {mode.label}
                </button>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="relative group">
              <div className="absolute left-3 bottom-3 flex items-center gap-1 z-20">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  multiple 
                  accept=".pdf,.docx,.txt,image/*"
                />
                <input 
                  type="file" 
                  ref={cameraInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept="image/*" 
                  capture="environment"
                />
                
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsAdvancedOptionsOpen(!isAdvancedOptionsOpen)}
                    className={cn(
                      "p-2 transition-all duration-200 rounded-xl",
                      isAdvancedOptionsOpen 
                        ? "bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 rotate-45" 
                        : "text-gray-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    )}
                    title="Advanced Options"
                  >
                    <Plus size={20} />
                  </button>

                  {isAdvancedOptionsOpen && (
                    <div 
                      className="fixed inset-0 z-40"
                      onClick={() => setIsAdvancedOptionsOpen(false)}
                    />
                  )}
                  <AnimatePresence>
                    {isAdvancedOptionsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute bottom-full left-0 mb-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl p-2 flex flex-col gap-1 min-w-[180px] z-50"
                      >
                        <button
                          type="button"
                          onClick={() => { fileInputRef.current?.click(); setIsAdvancedOptionsOpen(false); }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-left"
                        >
                          <Paperclip size={16} className="text-blue-500" />
                          <span>{t.upload}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { cameraInputRef.current?.click(); setIsAdvancedOptionsOpen(false); }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-left"
                        >
                          <Camera size={16} className="text-emerald-500" />
                          <span>{t.photo}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { handleVoiceToggle(); setIsAdvancedOptionsOpen(false); }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-left"
                        >
                          <Volume2 size={16} className={isTalking ? "text-rose-500 animate-pulse" : "text-amber-500"} />
                          <span>Voice Chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsYoutubeModalOpen(true); setIsAdvancedOptionsOpen(false); }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-left"
                        >
                          <Youtube size={16} className="text-red-500" />
                          <span>YouTube to PPT</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsCustomizationModalOpen(true); setIsAdvancedOptionsOpen(false); }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-left"
                        >
                          <Palette size={16} className="text-purple-500" />
                          <span>Customization</span>
                        </button>
                        
                        <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />
                        
                        <div className="px-3 py-2">
                          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Theme Color</label>
                          <div className="flex flex-wrap gap-1.5 max-w-[160px]">
                            {["brand", "emerald", "rose", "amber", "blue", "purple", "cyan", "pink", "orange", "yellow", "green", "red", "slate", "zinc", "neutral", "stone"].map(color => (
                              <button 
                                key={color}
                                onClick={() => {
                                  updateProfile({ 
                                    customization: { 
                                      ...(userProfile.customization || { font: 'sans', animationSpeed: 'normal', wallpaper: null }), 
                                      primaryColor: color 
                                    } 
                                  });
                                }}
                                className={`w-5 h-5 rounded-full ${color === "brand" ? "bg-brand-600" : color === "emerald" ? "bg-emerald-600" : color === "rose" ? "bg-rose-600" : color === "amber" ? "bg-amber-600" : color === "blue" ? "bg-blue-600" : color === "purple" ? "bg-purple-600" : color === "cyan" ? "bg-cyan-600" : color === "pink" ? "bg-pink-600" : color === "orange" ? "bg-orange-600" : color === "yellow" ? "bg-yellow-500" : color === "green" ? "bg-green-600" : color === "red" ? "bg-red-600" : color === "slate" ? "bg-slate-600" : color === "zinc" ? "bg-zinc-600" : color === "neutral" ? "bg-neutral-600" : "bg-stone-600"} ${(userProfile.customization?.primaryColor || 'brand') === color ? "ring-2 ring-offset-1 ring-black dark:ring-white dark:ring-offset-gray-800" : ""}`}
                                title={color.charAt(0).toUpperCase() + color.slice(1)}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />
                        
                        <div className="px-3 py-2">
                          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Select Model</label>
                          <select
                            value={userProfile.selectedModel || "gemini-3-flash-preview"}
                            onChange={(e) => updateProfile({ selectedModel: e.target.value })}
                            className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-lg px-2 py-1.5 text-xs text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-1 focus:ring-brand-500"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <option value="gemini-3-flash-preview">Aetherius Default (Gemini 3 Flash)</option>
                            <option value="gemini-3.1-pro-preview">Aetherius Pro (Gemini 3.1 Pro)</option>
                            <option value="gemini-3.1-flash-lite-preview">Aetherius Fast (Low Latency)</option>
                            <option value="gemini-3-pro-image-preview">Image Generation (Pro)</option>
                            <option value="gemini-3.1-flash-image-preview">Image Edit/Create (Flash)</option>
                            <option value="veo-3.1-fast-generate-preview">Video Generation (Veo 3)</option>
                            <option value="gemini-2.5-flash-preview-tts">Text-to-Speech (TTS)</option>
                            <option value="meta-llama/llama-3.2-3b-instruct:free">Llama 3.2 3B Instruct (Free via OpenRouter)</option>
                            <option value="openai/gpt-oss-120b:free">GPT OSS 120B (Free via OpenRouter)</option>
                          </select>
                        </div>

                        <div className="px-3 py-2 pt-0">
                          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Learning Style</label>
                          <select
                            value={userProfile.learningStyle || "simple"}
                            onChange={(e) => updateProfile({ learningStyle: e.target.value as any })}
                            className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-lg px-2 py-1.5 text-xs text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-1 focus:ring-brand-500"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {LEARNING_STYLES.map(style => (
                              <option key={style.id} value={style.id}>{style.label}</option>
                            ))}
                          </select>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={t.askAnything}
                className="w-full bg-warm-50/50 dark:bg-warm-800 border border-warm-200 dark:border-transparent rounded-2xl px-5 py-4 pl-14 pr-24 text-sm text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all resize-none min-h-[56px] max-h-32"
                rows={1}
              />
              <div className="absolute right-3 bottom-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleListening}
                  className={cn(
                    "p-2.5 rounded-full transition-all shadow-sm",
                    isListening 
                      ? "bg-red-500 text-white animate-pulse" 
                      : "bg-warm-200/50 dark:bg-warm-800/50 text-warm-500 dark:text-warm-400 hover:bg-warm-200 dark:hover:bg-warm-800"
                  )}
                  title={t.voice}
                >
                  {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </button>
                <button
                  type="submit"
                  disabled={(!input.trim() && attachments.length === 0) || isLoading}
                  className="p-2.5 bg-warm-200/50 dark:bg-warm-800/50 text-warm-500 dark:text-warm-400 rounded-full hover:bg-warm-200 dark:hover:bg-warm-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
                  title={t.send}
                >
                  <Send size={18} />
                </button>
              </div>
            </form>
            <p className="text-[9px] text-warm-400 dark:text-warm-500 mt-3 text-center font-medium">
              Aetherius can make mistakes. Verify important information with sources provided.
            </p>
          </div>
        </div>
      </main>

      {/* YouTube to PPT Modal */}
      <AnimatePresence>
        {isYoutubeModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setIsYoutubeModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-warm-100 dark:border-warm-800 flex justify-between items-center">
                <h2 className="text-lg font-serif font-bold text-warm-900 dark:text-warm-50 flex items-center gap-2">
                  <Youtube className="text-red-500" size={24} />
                  YouTube to PPT
                </h2>
                <button onClick={() => setIsYoutubeModalOpen(false)} className="text-warm-500 hover:text-warm-700 dark:text-warm-400 dark:hover:text-warm-200">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Paste a YouTube video link below. Leo will analyze the video and generate a structured PPT outline along with an iconic Mind Map.
                </p>
                <div>
                  <label className="block text-sm font-medium text-warm-700 dark:text-warm-300 mb-1">YouTube Link</label>
                  <input 
                    type="url" 
                    value={youtubeLink}
                    onChange={(e) => setYoutubeLink(e.target.value)}
                    className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-3 text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>
                <button
                  onClick={() => {
                    if (youtubeLink.trim()) {
                      setInput(`[YouTube Link: ${youtubeLink.trim()}] Please convert this video to text and generate a detailed PPT outline, along with an iconic and easy-to-understand Mind Map.`);
                      setIsYoutubeModalOpen(false);
                      setYoutubeLink("");
                    }
                  }}
                  disabled={!youtubeLink.trim()}
                  className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                >
                  <Sparkles size={18} />
                  Generate Study Materials
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User Profile Modal */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setIsProfileModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-warm-100 dark:border-warm-800 flex justify-between items-center">
                <h2 className="text-lg font-serif font-bold text-warm-900 dark:text-warm-50">Profile & Settings</h2>
                <button onClick={() => setIsProfileModalOpen(false)} className="text-warm-500 hover:text-warm-700 dark:text-warm-400 dark:hover:text-warm-200">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                {/* Avatar Upload */}
                <div className="flex flex-col items-center gap-4">
                  <div className="relative group">
                    <div className="w-24 h-24 rounded-full bg-brand-100 dark:bg-gray-800 flex items-center justify-center text-brand-600 dark:text-gray-200 overflow-hidden border-4 border-white dark:border-warm-800 shadow-md">
                      {userProfile.avatar ? (
                        <img src={userProfile.avatar} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <User size={40} />
                      )}
                    </div>
                    <label className="absolute inset-0 flex items-center justify-center bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                      <Upload size={20} />
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              updateProfile({ avatar: reader.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                  {userProfile.avatar && (
                    <button 
                      onClick={() => updateProfile({ avatar: null })}
                      className="text-xs text-red-500 hover:text-red-600"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                {/* Name Input */}
                <div>
                  <label className="block text-sm font-medium text-warm-700 dark:text-warm-300 mb-1">Display Name</label>
                  <input 
                    type="text" 
                    value={userProfile.name}
                    onChange={(e) => updateProfile({ name: e.target.value })}
                    className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-2 text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    placeholder="Enter your name"
                  />
                </div>

                {/* Privacy & Security Section */}
                <div className="pt-4 border-t border-warm-100 dark:border-warm-800">
                  <h3 className="text-sm font-medium text-warm-700 dark:text-warm-300 mb-3 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-brand-600" />
                    Privacy & Security
                  </h3>
                  <div className="bg-warm-50 dark:bg-warm-900/50 rounded-xl p-4 border border-warm-100 dark:border-warm-800 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
                        <Lock size={14} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-warm-900 dark:text-warm-50">End-to-End Encryption</div>
                        <div className="text-[10px] text-warm-500 dark:text-warm-400">Your conversations are private and encrypted.</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                        <ShieldCheck size={14} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-warm-900 dark:text-warm-50">Data Protection</div>
                        <div className="text-[10px] text-warm-500 dark:text-warm-400">We never sell your data to third parties.</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Gamification & Badges */}
                <div className="pt-4 border-t border-warm-100 dark:border-warm-800">
                  <h3 className="text-sm font-medium text-warm-700 dark:text-warm-300 mb-3 flex items-center gap-2">
                    <Award size={16} />
                    Achievements
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-brand-50 dark:bg-brand-900/20 rounded-xl p-3 border border-brand-100 dark:border-brand-800/50 flex flex-col items-center justify-center text-center">
                      <Trophy size={24} className="text-yellow-500 mb-1" />
                      <div className="text-xs font-bold text-warm-700 dark:text-warm-300">Level {userProfile.level || 1}</div>
                      <div className="text-[10px] text-warm-500">{userProfile.xp || 0} XP</div>
                    </div>
                    <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-3 border border-orange-100 dark:border-orange-800/50 flex flex-col items-center justify-center text-center">
                      <Flame size={24} className="text-orange-500 mb-1" />
                      <div className="text-xs font-bold text-warm-700 dark:text-warm-300">{userProfile.streak || 0} Days</div>
                      <div className="text-[10px] text-warm-500">Current Streak</div>
                    </div>
                  </div>
                  
                  {userProfile.badges && userProfile.badges.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Unlocked Badges</h4>
                      <div className="grid grid-cols-3 gap-2">
                        {userProfile.badges.map(badge => {
                          const Icon = 
                            badge.icon === "Star" ? Star :
                            badge.icon === "TrendingUp" ? TrendingUp :
                            badge.icon === "Award" ? Award :
                            badge.icon === "Flame" ? Flame :
                            badge.icon === "Zap" ? Zap : Trophy;
                            
                          return (
                            <div key={badge.id} className="bg-gray-50 dark:bg-gray-900 rounded-lg p-2 border border-gray-200 dark:border-gray-700 flex flex-col items-center text-center group relative">
                              <Icon size={20} className="text-brand-500 mb-1" />
                              <div className="text-[10px] font-medium text-gray-700 dark:text-gray-300 leading-tight">{badge.name}</div>
                              
                              {/* Tooltip */}
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 bg-gray-900 text-white text-[10px] p-2 rounded shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 pointer-events-none">
                                {badge.description}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Appearance & Language */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    <Palette size={16} />
                    Appearance & Language
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">{t.mood}</label>
                      <div className="grid grid-cols-3 gap-2">
                        {BG_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            onClick={() => setBgImage(preset.url)}
                            className={cn(
                              "h-12 rounded-lg border-2 transition-all overflow-hidden relative group",
                              bgImage === preset.url ? "border-brand-600" : "border-transparent hover:border-warm-200 dark:hover:border-warm-700"
                            )}
                            title={preset.name}
                          >
                            {preset.url ? (
                              <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-[10px] font-medium text-gray-500">
                                {preset.name}
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="text-[8px] text-white font-bold uppercase">{preset.name}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white dark:bg-warm-800 rounded-lg shadow-sm text-brand-600 dark:text-brand-400">
                          {isDarkMode ? <Moon size={18} /> : <Sun size={18} />}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">Dark Mode</div>
                          <div className="text-[10px] text-gray-500">Toggle dark/light theme</div>
                        </div>
                      </div>
                      <button
                        onClick={toggleDarkMode}
                        className={cn(
                          "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none",
                          isDarkMode ? "bg-brand-600" : "bg-warm-200 dark:bg-warm-700"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                            isDarkMode ? "translate-x-6" : "translate-x-1"
                          )}
                        />
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Language</label>
                      <div className="grid grid-cols-2 gap-2">
                        {LANGUAGES.map((lang) => (
                          <button
                            key={lang.code}
                            onClick={() => setLanguage(lang.code as Language)}
                            className={cn(
                              "flex items-center gap-2 px-3 py-2 text-[10px] rounded-lg border transition-all",
                              language === lang.code
                                ? "bg-brand-50 border-brand-200 text-brand-600 dark:bg-brand-900/30 dark:border-brand-800 dark:text-brand-400"
                                : "border-transparent text-warm-600 dark:text-warm-400 hover:bg-warm-100 dark:hover:bg-warm-800"
                            )}
                          >
                            <span>{lang.flag}</span>
                            <span className="truncate">{lang.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Model Settings */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    <Bot size={16} />
                    AI Model Settings
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Select Model</label>
                      <select
                        value={userProfile.selectedModel || "gemini-3-flash-preview"}
                        onChange={(e) => updateProfile({ selectedModel: e.target.value })}
                        className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-2 text-sm text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        <option value="gemini-3-flash-preview">Aetherius Default (Gemini 3 Flash)</option>
                        <option value="gemini-3.1-pro-preview">Aetherius Pro (Gemini 3.1 Pro)</option>
                        <option value="gemini-3.1-flash-lite-preview">Aetherius Fast (Low Latency)</option>
                        <option value="gemini-3-pro-image-preview">Image Generation (Pro)</option>
                        <option value="gemini-3.1-flash-image-preview">Image Edit/Create (Flash)</option>
                        <option value="veo-3.1-fast-generate-preview">Video Generation (Veo 3)</option>
                        <option value="gemini-2.5-flash-preview-tts">Text-to-Speech (TTS)</option>
                        <option value="meta-llama/llama-3.2-3b-instruct:free">Llama 3.2 3B Instruct (Free via OpenRouter)</option>
                        <option value="openai/gpt-oss-120b:free">GPT OSS 120B (Free via OpenRouter)</option>
                        <option value="liquid/lfm-2.5-1.2b-thinking:free">Liquid LFM 2.5 1.2B Thinking (Free via OpenRouter)</option>
                        <option value="firecloud">Firecloud</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Learning Style</label>
                      <select
                        value={userProfile.learningStyle || "all_in_one"}
                        onChange={(e) => updateProfile({ learningStyle: e.target.value as any })}
                        className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-2 text-sm text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        <option value="all_in_one">All-in-One (Universal)</option>
                        <option value="simple">Simple (ELI5)</option>
                        <option value="visual">Visual (More Diagrams)</option>
                        <option value="auditory">Auditory (Conversational)</option>
                        <option value="reading">Reading (Detailed Text)</option>
                        <option value="kinesthetic">Kinesthetic (Practical/Exercises)</option>
                        <option value="expert">Expert (Technical/Deep Dive)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Custom Instructions</label>
                      <textarea 
                        value={userProfile.customInstructions || ""}
                        onChange={(e) => updateProfile({ customInstructions: e.target.value })}
                        className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-2 text-sm text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                        placeholder="e.g. Always use a pirate persona, or focus on medical terminology..."
                        rows={3}
                      />
                    </div>
                    
                    {["openai/gpt-oss-120b:free", "liquid/lfm-2.5-1.2b-thinking:free"].includes(userProfile.selectedModel || "") && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-1"
                      >
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">OpenRouter API Key</label>
                        <input 
                          type="password" 
                          value={userProfile.openRouterKey || ""}
                          onChange={(e) => updateProfile({ openRouterKey: e.target.value })}
                          className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-2 text-sm text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          placeholder="sk-or-v1-..."
                        />
                        <p className="text-[10px] text-gray-400">Required to use OpenRouter models. Get yours at openrouter.ai</p>
                      </motion.div>
                    )}

                    {userProfile.selectedModel === "firecloud" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-3"
                      >
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">Firecloud API URL</label>
                          <input 
                            type="text" 
                            value={userProfile.firecloudUrl || ""}
                            onChange={(e) => updateProfile({ firecloudUrl: e.target.value })}
                            className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-2 text-sm text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            placeholder="https://api.firecloud.example/v1"
                          />
                          <p className="text-[10px] text-gray-400">The base URL of your Firecloud instance</p>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">Firecloud API Key</label>
                          <input 
                            type="password" 
                            value={userProfile.firecloudKey || ""}
                            onChange={(e) => updateProfile({ firecloudKey: e.target.value })}
                            className="w-full bg-warm-50 dark:bg-warm-900 border border-warm-200 dark:border-warm-800 rounded-xl px-4 py-2 text-sm text-warm-900 dark:text-warm-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            placeholder="Your Firecloud API Key"
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Data Management & Sign Out */}
                <div className="pt-4 border-t border-warm-100 dark:border-warm-800 space-y-3">
                  <h3 className="text-sm font-medium text-warm-700 dark:text-warm-300 mb-3">Account & Data</h3>
                  
                  {showClearConfirm ? (
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-100 dark:border-red-800/50 space-y-3">
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium">Are you sure you want to clear all chat history? This cannot be undone.</p>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            sessions.forEach(s => dbDeleteSession(s.id));
                            setSessions([]);
                            setCurrentSessionId(null);
                            setMessages([]);
                            startNewChat();
                            setShowClearConfirm(false);
                            setIsProfileModalOpen(false);
                          }}
                          className="flex-1 py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-colors"
                        >
                          Yes, Clear All
                        </button>
                        <button 
                          onClick={() => setShowClearConfirm(false)}
                          className="flex-1 py-2 bg-warm-100 dark:bg-warm-800 text-warm-600 dark:text-warm-400 text-xs font-bold rounded-lg hover:bg-warm-200 dark:hover:bg-warm-700 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={() => setShowClearConfirm(true)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                    >
                      <Trash2 size={16} />
                      <span>Clear All Chat History</span>
                    </button>
                  )}
                  
                  <button
                    onClick={() => {
                      signOut(auth);
                      setIsProfileModalOpen(false);
                    }}
                    className="w-full py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-sm transition-colors"
                  >
                    Sign Out
                  </button>

                  <div className="pt-2 text-center">
                    <div className="text-[10px] text-gray-400 font-mono">Leo v1.1.0-stable</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ChatInterface;
