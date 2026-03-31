export type Language = "en" | "hi" | "es" | "fr" | "de" | "zh";

export interface Translations {
  appName: string;
  newChat: string;
  recentChats: string;
  quickActions: string;
  creatorMode: string;
  creatorDesc: string;
  askAnything: string;
  thinking: string;
  typing: string;
  live: string;
  mistakes: string;
  suggestions: string;
  pronunciation: string;
  upload: string;
  photo: string;
  voice: string;
  send: string;
  mood: string;
  readAloud: string;
  studyPlan: string;
  mindMap: string;
  practiceQuiz: string;
  summary: string;
  progressTracker: string;
  topics: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    appName: "Aetherius",
    newChat: "New Chat",
    recentChats: "Recent Chats",
    quickActions: "Quick Actions",
    creatorMode: "Creator Mode Active",
    creatorDesc: "Ask me to create slides, quizzes, or cheat sheets for any topic.",
    askAnything: "Ask Aetherius anything...",
    thinking: "Aetherius is searching & thinking...",
    typing: "Aetherius is typing...",
    live: "Aetherius Live",
    mistakes: "Aetherius can make mistakes. Verify important information with sources provided.",
    suggestions: "Suggested for you",
    pronunciation: "Pronunciation Guide",
    upload: "Upload syllabus or file",
    photo: "Take a photo",
    voice: "Start voice input",
    send: "Send message",
    mood: "Mood & Background",
    readAloud: "Read aloud",
    studyPlan: "Study Plan",
    mindMap: "Mind Map",
    practiceQuiz: "Practice Quiz",
    summary: "Summary",
    progressTracker: "Progress Tracker",
    topics: "Topics",
  },
  hi: {
    appName: "Aetherius",
    newChat: "नई चैट",
    recentChats: "हाल की चैट",
    quickActions: "त्वरित कार्रवाई",
    creatorMode: "क्रिएटर मोड सक्रिय",
    creatorDesc: "मुझसे किसी भी विषय के लिए स्लाइड, क्विज़ या चीट शीट बनाने के लिए कहें।",
    askAnything: "Aetherius से कुछ भी पूछें...",
    thinking: "Aetherius खोज और सोच रहा है...",
    typing: "Aetherius टाइप कर रहा है...",
    live: "Aetherius लाइव",
    mistakes: "Aetherius गलतियाँ कर सकता है। प्रदान किए गए स्रोतों के साथ महत्वपूर्ण जानकारी सत्यापित करें।",
    suggestions: "आपके लिए सुझाया गया",
    pronunciation: "उच्चारण गाइड",
    upload: "पाठ्यक्रम या फ़ाइल अपलोड करें",
    photo: "फोटो लें",
    voice: "वॉयस इनपुट शुरू करें",
    send: "संदेश भेजें",
    mood: "मूड और बैकग्राउंड",
    readAloud: "ज़ोर से पढ़ें",
    studyPlan: "अध्ययन योजना",
    mindMap: "माइंड मैप",
    practiceQuiz: "अभ्यास प्रश्नोत्तरी",
    summary: "सारांश",
    progressTracker: "प्रगति ट्रैकर",
    topics: "विषय",
  },
  es: {
    appName: "Aetherius",
    newChat: "Nuevo Chat",
    recentChats: "Chats Recientes",
    quickActions: "Acciones Rápidas",
    creatorMode: "Modo Creador Activo",
    creatorDesc: "Pídeme que cree diapositivas, cuestionarios o hojas de trucos para cualquier tema.",
    askAnything: "Pregúntale cualquier cosa a Aetherius...",
    thinking: "Aetherius está buscando y pensando...",
    typing: "Aetherius está escribiendo...",
    live: "Aetherius en Vivo",
    mistakes: "Aetherius puede cometer errores. Verifica la información importante con las fuentes proporcionadas.",
    suggestions: "Sugerido para ti",
    pronunciation: "Guía de Pronunciación",
    upload: "Subir programa o archivo",
    photo: "Tomar una foto",
    voice: "Iniciar entrada de voz",
    send: "Enviar mensaje",
    mood: "Estado de ánimo y Fondo",
    readAloud: "Leer en voz alta",
    studyPlan: "Plan de Estudio",
    mindMap: "Mapa Mental",
    practiceQuiz: "Cuestionario de Práctica",
    summary: "Resumen",
    progressTracker: "Seguimiento de Progreso",
    topics: "Temas",
  },
  fr: {
    appName: "Aetherius",
    newChat: "Nouveau Chat",
    recentChats: "Chats Récents",
    quickActions: "Actions Rapides",
    creatorMode: "Mode Créateur Actif",
    creatorDesc: "Demandez-moi de créer des diapositives, des quiz ou des fiches de révision pour n'importe quel sujet.",
    askAnything: "Demandez n'importe quoi à Aetherius...",
    thinking: "Aetherius cherche et réfléchit...",
    typing: "Aetherius écrit...",
    live: "Aetherius en Direct",
    mistakes: "Aetherius peut faire des erreurs. Vérifiez les informations importantes avec les sources fournies.",
    suggestions: "Suggéré pour vous",
    pronunciation: "Guide de Prononciation",
    upload: "Télécharger le programme ou un fichier",
    photo: "Prendre une photo",
    voice: "Démarrer la saisie vocale",
    send: "Envoyer le message",
    mood: "Ambiance et Arrière-plan",
    readAloud: "Lire à haute voix",
    studyPlan: "Plan d'Étude",
    mindMap: "Carte Mentale",
    practiceQuiz: "Quiz d'Entraînement",
    summary: "Résumé",
    progressTracker: "Suivi des Progrès",
    topics: "Sujets",
  },
  de: {
    appName: "Aetherius",
    newChat: "Neuer Chat",
    recentChats: "Letzte Chats",
    quickActions: "Schnellaktionen",
    creatorMode: "Erstellermodus Aktiv",
    creatorDesc: "Bitten Sie mich, Folien, Quizze oder Spickzettel für jedes Thema zu erstellen.",
    askAnything: "Fragen Sie Aetherius alles...",
    thinking: "Aetherius sucht und denkt nach...",
    typing: "Aetherius schreibt...",
    live: "Aetherius Live",
    mistakes: "Aetherius kann Fehler machen. Überprüfen Sie wichtige Informationen mit den bereitgestellten Quellen.",
    suggestions: "Für Sie vorgeschlagen",
    pronunciation: "Ausspracheführer",
    upload: "Lehrplan oder Datei hochladen",
    photo: "Ein Foto machen",
    voice: "Spracheingabe starten",
    send: "Nachricht senden",
    mood: "Stimmung & Hintergrund",
    readAloud: "Vorlesen",
    studyPlan: "Studienplan",
    mindMap: "Mindmap",
    practiceQuiz: "Übungsquiz",
    summary: "Zusammenfassung",
    progressTracker: "Fortschrittsanzeige",
    topics: "Themen",
  },
  zh: {
    appName: "Aetherius",
    newChat: "新聊天",
    recentChats: "最近的聊天",
    quickActions: "快速操作",
    creatorMode: "创作者模式已激活",
    creatorDesc: "让我为任何主题创建幻灯片、测验或备忘单。",
    askAnything: "问 Aetherius 任何事情...",
    thinking: "Aetherius 正在搜索和思考...",
    typing: "Aetherius 正在输入...",
    live: "Aetherius 直播",
    mistakes: "Aetherius 可能会犯错。请通过提供的来源核实重要信息。",
    suggestions: "为你推荐",
    pronunciation: "发音指南",
    upload: "上传教学大纲或文件",
    photo: "拍照",
    voice: "开始语音输入",
    send: "发送消息",
    mood: "心情与背景",
    readAloud: "朗读",
    studyPlan: "学习计划",
    mindMap: "思维导图",
    practiceQuiz: "练习测试",
    summary: "总结",
    progressTracker: "进度追踪",
    topics: "主题",
  },
};

export const LANGUAGES = [
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "hi", name: "हिन्दी", flag: "🇮🇳" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "zh", name: "中文", flag: "🇨🇳" },
];
