import React from "react";
import { motion } from "motion/react";
import { Sparkles, BookOpen, Layout, HelpCircle, FileText } from "lucide-react";
import { LeoLogo } from "./LeoLogo";

interface WelcomeScreenProps {
  onAction: (prompt: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onAction }) => {
  const suggestions = [
    { icon: Sparkles, label: "Explain simply", prompt: "Explain [topic] like I'm 10." },
    { icon: BookOpen, label: "Study Plan", prompt: "Create a weekly study plan for [subject]." },
    { icon: Layout, label: "Mind Map", prompt: "Draw a mind map of [topic]." },
    { icon: HelpCircle, label: "Practice Quiz", prompt: "Create a 5-question quiz on [topic]." },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center h-full text-center p-6 space-y-8"
    >
      <div className="w-24 h-24">
        <LeoLogo className="w-full h-full" />
      </div>
      
      <div className="space-y-2">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white tracking-tight font-serif">
          I am Leo.
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 max-w-md">
          Your smart, secure AI mentor. I know the secrets of the world, from news to politics. What shall we explore today?
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-lg">
        {suggestions.map((s, i) => (
          <button
            key={i}
            onClick={() => onAction(s.prompt)}
            className="flex flex-col items-center gap-3 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm hover:shadow-md"
          >
            <s.icon className="text-brand-600" size={24} />
            <span className="font-medium text-gray-900 dark:text-white">{s.label}</span>
          </button>
        ))}
      </div>
    </motion.div>
  );
};
