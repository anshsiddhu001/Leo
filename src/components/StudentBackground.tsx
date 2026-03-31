import React from 'react';
import { motion } from 'framer-motion';
import { Book, Star, Sparkles, GraduationCap, Lightbulb, Pencil, Compass, Globe, Atom, Calculator } from 'lucide-react';

export const StudentBackground = () => {
  const icons = [Book, Star, Sparkles, GraduationCap, Lightbulb, Pencil, Compass, Globe, Atom, Calculator];
  
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Subtle animated gradient background */}
      <div className="absolute inset-0 opacity-20 dark:opacity-10 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-brand-300 via-transparent to-transparent" />
      <div className="absolute inset-0 opacity-20 dark:opacity-10 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-purple-300 via-transparent to-transparent" />
      
      {/* Floating Icons */}
      <div className="absolute inset-0 opacity-[0.06] dark:opacity-[0.08]">
        {Array.from({ length: 20 }).map((_, i) => {
          const Icon = icons[i % icons.length];
          const size = Math.random() * 50 + 20;
          const startX = Math.random() * 100;
          const startY = Math.random() * 100;
          const duration = Math.random() * 30 + 30;
          const delay = Math.random() * 15;
          
          return (
            <motion.div
              key={i}
              className="absolute text-brand-500 dark:text-brand-400"
              initial={{ 
                x: `${startX}vw`, 
                y: `${startY}vh`, 
                rotate: 0,
                scale: 0.8
              }}
              animate={{ 
                x: [`${startX}vw`, `${(startX + 15) % 100}vw`, `${(startX - 15 + 100) % 100}vw`, `${startX}vw`],
                y: [`${startY}vh`, `${(startY - 15 + 100) % 100}vh`, `${(startY + 15) % 100}vh`, `${startY}vh`],
                rotate: [0, 120, 240, 360],
                scale: [0.8, 1.1, 0.9, 0.8]
              }}
              transition={{ 
                duration, 
                repeat: Infinity,
                ease: "linear",
                delay
              }}
            >
              <Icon size={size} strokeWidth={1.5} />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
