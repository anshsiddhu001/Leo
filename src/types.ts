export type Role = "user" | "assistant";

export interface Attachment {
  name: string;
  type: string;
  data: string; // base64
}

export interface Message {
  role: Role;
  content: string;
  timestamp: number;
  suggestions?: string[];
  attachments?: Attachment[];
  pronunciations?: string[];
}

export interface ProgressItem {
  id: string;
  topic: string;
  isCompleted: boolean;
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  unlockedAt: number;
}

export interface UserProfile {
  name: string;
  avatar: string | null;
  selectedModel?: string;
  openRouterKey?: string;
  firecloudUrl?: string;
  firecloudKey?: string;
  xp?: number;
  level?: number;
  streak?: number;
  lastActiveDate?: string;
  badges?: Badge[];
  language?: string;
  bgImage?: string | null;
  customInstructions?: string;
  learningStyle?: "visual" | "auditory" | "reading" | "kinesthetic" | "simple" | "expert" | "all_in_one";
  customization?: {
    font: string;
    primaryColor: string;
    animationSpeed: string;
    wallpaper: string | null;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  progress?: ProgressItem[];
}
