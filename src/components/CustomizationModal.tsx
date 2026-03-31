import React, { useState } from "react";
import { X, Palette, Type, Zap, Image as ImageIcon } from "lucide-react";
import { UserProfile } from "../types";
import { saveUserProfile } from "../lib/db";
import { auth } from "../firebase";

interface CustomizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  setUserProfile: (profile: UserProfile) => void;
}

export const CustomizationModal: React.FC<CustomizationModalProps> = ({ isOpen, onClose, userProfile, setUserProfile }) => {
  const [customization, setCustomization] = useState(userProfile.customization || {
    font: "sans",
    primaryColor: "brand",
    animationSpeed: "normal",
    wallpaper: null
  });

  const saveCustomization = async () => {
    const updatedProfile = { ...userProfile, customization };
    setUserProfile(updatedProfile);
    if (auth.currentUser) {
      await saveUserProfile(auth.currentUser.uid, updatedProfile);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2"><Palette /> Customization</h2>
          <button onClick={onClose}><X /></button>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Font</label>
            <select 
              value={customization.font}
              onChange={(e) => setCustomization({...customization, font: e.target.value})}
              className="w-full p-2 rounded-lg border dark:bg-gray-800"
            >
              <option value="sans">Sans Serif</option>
              <option value="serif">Serif</option>
              <option value="mono">Monospace</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Primary Color</label>
            <div className="flex flex-wrap gap-2">
              {["brand", "emerald", "rose", "amber", "blue", "purple", "cyan", "pink", "orange", "yellow", "green", "red", "slate", "zinc", "neutral", "stone"].map(color => (
                <button 
                  key={color}
                  onClick={() => setCustomization({...customization, primaryColor: color})}
                  className={`w-8 h-8 rounded-full ${color === "brand" ? "bg-brand-600" : color === "emerald" ? "bg-emerald-600" : color === "rose" ? "bg-rose-600" : color === "amber" ? "bg-amber-600" : color === "blue" ? "bg-blue-600" : color === "purple" ? "bg-purple-600" : color === "cyan" ? "bg-cyan-600" : color === "pink" ? "bg-pink-600" : color === "orange" ? "bg-orange-600" : color === "yellow" ? "bg-yellow-500" : color === "green" ? "bg-green-600" : color === "red" ? "bg-red-600" : color === "slate" ? "bg-slate-600" : color === "zinc" ? "bg-zinc-600" : color === "neutral" ? "bg-neutral-600" : "bg-stone-600"} ${customization.primaryColor === color ? "ring-2 ring-offset-2 ring-black dark:ring-white" : ""}`}
                  title={color.charAt(0).toUpperCase() + color.slice(1)}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Animation Speed</label>
            <select 
              value={customization.animationSpeed}
              onChange={(e) => setCustomization({...customization, animationSpeed: e.target.value})}
              className="w-full p-2 rounded-lg border dark:bg-gray-800"
            >
              <option value="slow">Slow</option>
              <option value="normal">Normal</option>
              <option value="fast">Fast</option>
            </select>
          </div>
        </div>

        <button 
          onClick={saveCustomization}
          className="w-full mt-6 bg-brand-600 text-white py-2 rounded-lg font-bold"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
};
