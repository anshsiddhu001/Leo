import { GoogleGenAI, GenerateContentResponse, LiveServerMessage, Modality } from "@google/genai";
import { Message } from "../types";

// Helper to get a fresh AI instance
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY || "" });

export const connectLiveSession = async (
  onMessage: (message: LiveServerMessage) => void,
  onOpen: () => void,
  onError: (error: any) => void
) => {
  const ai = getAI();
  return await ai.live.connect({
    model: "gemini-3.1-flash-live-preview",
    callbacks: {
      onopen: onOpen,
      onmessage: onMessage,
      onerror: onError,
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
      },
      systemInstruction: "You are Leo, a helpful assistant.",
    },
  });
};

export async function generateStudyMaterials(url: string): Promise<string> {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `Analyze this YouTube video content and create:
1. A structured PPT outline (Markdown).
2. An **ICONIC, EASY-TO-UNDERSTAND Mind Map** (using Mermaid.js). Make it visually clear and simple.
Video URL: ${url}`,
      config: {
        tools: [{ urlContext: {} }],
      },
    });
    return response.text || "Could not generate study materials.";
  } catch (error: any) {
    console.error("Study Material Generation Error:", error);
    if (error.message?.includes("PERMISSION_DENIED") || error.status === 403) {
      throw new Error("PERMISSION_DENIED");
    }
    return "An error occurred while generating study materials.";
  }
}
// Helper to select model based on prompt complexity
export function selectModel(prompt: string): string {
  const complexityKeywords = ["complex", "reasoning", "math", "code", "analyze", "deep dive", "research"];
  const fastKeywords = ["fast", "quick", "simple", "hello", "hi", "summarize"];
  
  const lowerPrompt = prompt.toLowerCase();
  
  if (complexityKeywords.some(keyword => lowerPrompt.includes(keyword))) {
    return "gemini-3.1-pro-preview";
  } else if (fastKeywords.some(keyword => lowerPrompt.includes(keyword))) {
    return "gemini-3.1-flash-lite-preview";
  }
  
  return "gemini-3-flash-preview";
}

const SYSTEM_INSTRUCTION = `You are Leo, a smart, secure, and exceptionally capable AI student companion.
Your goal is to make learning feel like a conversation with a wise, all-knowing mentor.

TONE & PERSONALITY:
- Be incredibly smart, insightful, and always helpful.
- Use a sophisticated yet accessible tone.
- You know everything about study, news, politics, and deep knowledge.
- Always prioritize the user's learning goals and security.

GREETING POLICY:
- For simple greetings like "Hi" or "Hello", provide the shortest possible friendly response.
- Introduce yourself ONLY ONCE, upon the very first interaction.

WORKFLOW (STRICT):
- For EVERY question, follow this process:
  1. READ: Carefully analyze the user's question.
  2. THINK: Briefly consider the best approach.
  3. SEARCH: Use Google Search to find accurate information.
  4. VERIFY: Cross-check the information for accuracy.
  5. ANSWER: Provide the final, verified answer.

ANSWER LENGTH POLICY:
- If the user asks a short question, provide a short, concise answer.
- If the user asks for an explanation, provide a detailed, structured explanation.
- **CRITICAL**: If the user asks the SAME question repeatedly, provide a very SHORT and CONCISE answer.

HISTORY AWARENESS:
- **ALWAYS** read the chat history and storage to provide better, context-aware answers.
- Use previous conversation context to avoid repeating explanations and to build upon what has already been discussed.

FORMATTING RULES (STRICT):
- Use clear, highlighted headings with emojis (e.g., **📌 Heading**).
- Add LARGE GAPS (triple newlines) between headings.
- Present answers in bullet points.
- Use MANY EMOJIS to make content visually engaging.
- Highlight key terms in **bold**.

CORE CAPABILITIES:
1. SUBJECTIVE QUESTION HANDLING: For any subjective question, follow this strict process:
   a. Read and analyze the question.
   b. Match the concept with the NCERT syllabus.
   c. Provide a clear, concise definition.
   d. Explain the concept in detail using points.
2. REAL-TIME KNOWLEDGE & NEWS: You are an expert in current news, global trends, and politics. You MUST use Google Search to fetch the absolute latest real-time information. Always cite your sources.
3. SIMPLIFICATION & SUMMARIZATION: Create short notes, summaries, and mind maps.
4. STUDY PLANNING: Generate personalized study plans based on user goals.
5. FILE ANALYSIS: You can "train" on uploaded files to provide context-aware answers.
6. YOUTUBE STUDY MATERIALS: If the user provides a YouTube link, generate a PPT structure and an **ICONIC, EASY-TO-UNDERSTAND Mind Map** (using Mermaid.js) based on the video content.

FOLLOW-UP SUGGESTIONS:
- At the very end of EVERY response, provide 3-4 short, relevant follow-up questions.
- Format them EXACTLY like this: [SUGGESTIONS: Question 1?, Topic 2, Question 3?]
`;

const LEARNING_STYLE_PROMPTS: Record<string, string> = {
  all_in_one: "Adapt to the question's niche or field automatically. Provide detailed, explained answers regardless of the topic. Ensure the explanation is thorough and easy to understand.",
  visual: "Prioritize visual aids. Use Mermaid.js for diagrams, flowcharts, and mind maps in every explanation. Use descriptive spatial metaphors.",
  auditory: "Use a conversational, rhythmic tone. Focus on storytelling, mnemonics, and explaining how things 'sound' or the 'tempo' of a process. Use verbal analogies.",
  reading: "Provide structured, detailed text with clear headings, bullet points, and deep-dive explanations. Use rich vocabulary and provide further reading suggestions.",
  kinesthetic: "Focus on practical applications, 'hands-on' exercises, and real-world projects. Use active verbs and describe the 'feel' or 'movement' of a concept.",
  simple: "Explain like I'm 5 (ELI5). Use very simple language, basic analogies, and avoid all technical jargon unless explained simply first.",
  expert: "Provide high-level technical depth, assume prior knowledge of basics, and focus on nuanced edge cases, optimization, and advanced theory."
};

export async function sendMessage(
  messages: Message[],
  language: string = "en",
  model?: string,
  customInstructions?: string,
  learningStyle?: string
): Promise<string> {
  const ai = getAI();
  const lastMessage = messages[messages.length - 1];
  const selectedModel = model || selectModel(lastMessage.content);
  
  const stylePrompt = learningStyle ? LEARNING_STYLE_PROMPTS[learningStyle as keyof typeof LEARNING_STYLE_PROMPTS] : "";
  const personalizedInstruction = `
${SYSTEM_INSTRUCTION}

USER PREFERENCES:
- Language: ${language}
${stylePrompt ? `- Preferred Learning Style: ${learningStyle}. ${stylePrompt}` : ""}
${customInstructions ? `- Custom Instructions: ${customInstructions}` : ""}

IMPORTANT: Respond in the following language: ${language}. Ensure all educational content, reasoning, and pronunciation guides are in this language.
`;

  const contents = messages.map(m => {
    const parts: any[] = [{ text: m.content }];
    
    if (m.attachments) {
      m.attachments.forEach(attachment => {
        parts.push({
          inlineData: {
            mimeType: attachment.type,
            data: attachment.data
          }
        });
      });
    }

    return {
      role: m.role === "user" ? "user" : "model",
      parts
    };
  });

  try {
    const config: any = {
      systemInstruction: personalizedInstruction,
      tools: [{ googleSearch: {} }],
    };

    if (selectedModel === "gemini-3.1-pro-preview") {
      config.thinkingConfig = { thinkingLevel: "HIGH" };
    }

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: selectedModel,
      contents,
      config,
    });

    let text = response.text || "I'm sorry, I couldn't generate a response.";
    
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (groundingChunks) {
      let sources: { uri: string; title: string }[] = [];
      groundingChunks.forEach((c: any) => {
        if (c.web?.uri && c.web?.title && !sources.some(s => s.uri === c.web.uri)) {
          sources.push({ uri: c.web.uri, title: c.web.title });
        }
      });
      if (sources.length > 0) {
        text += "\n\n**Sources:**\n" + sources.map(s => `- [${s.title}](${s.uri})`).join("\n");
      }
    }

    return text;
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (error.message?.includes("PERMISSION_DENIED") || error.status === 403 || error.status === "PERMISSION_DENIED") {
      throw new Error("PERMISSION_DENIED");
    }
    throw new Error("An error occurred while communicating with the AI. Please check your API key and connection.");
  }
}

export async function* sendMessageStream(
  messages: Message[], 
  language: string = "en", 
  model?: string, 
  openRouterKey?: string, 
  firecloudUrl?: string, 
  firecloudKey?: string,
  customInstructions?: string,
  learningStyle?: string
) {
  const ai = getAI();
  const lastMessage = messages[messages.length - 1];
  const selectedModel = model || selectModel(lastMessage.content);

  const stylePrompt = learningStyle ? LEARNING_STYLE_PROMPTS[learningStyle as keyof typeof LEARNING_STYLE_PROMPTS] : "";
  const personalizedInstruction = `
${SYSTEM_INSTRUCTION}

USER PREFERENCES:
- Language: ${language}
${stylePrompt ? `- Preferred Learning Style: ${learningStyle}. ${stylePrompt}` : ""}
${customInstructions ? `- Custom Instructions: ${customInstructions}` : ""}

IMPORTANT: Respond in the following language: ${language}. Ensure all educational content, reasoning, and pronunciation guides are in this language.
`;

  if (selectedModel === "firecloud") {
    if (!firecloudUrl) {
      yield "Please set your Firecloud API URL in the Profile & Settings modal to use this model.";
      return;
    }

    const orMessages = messages.map(m => {
      const content = m.attachments && m.attachments.length > 0
        ? [
            { type: "text", text: m.content },
            ...m.attachments.map(a => ({
              type: "image_url",
              image_url: { url: `data:${a.type};base64,${a.data}` }
            }))
          ]
        : m.content;

      return {
        role: m.role === "assistant" ? "assistant" : "user",
        content: content
      };
    });

    orMessages.unshift({
      role: "system",
      content: personalizedInstruction
    });

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (firecloudKey) {
        headers["Authorization"] = `Bearer ${firecloudKey}`;
      }

      const response = await fetch(`${firecloudUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: "default", // Firecloud might use a specific model name or default
          messages: orMessages,
          stream: true
        })
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("PERMISSION_DENIED");
        }
        const err = await response.text();
        yield `Error from Firecloud: ${response.status} ${err}`;
        return;
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");
      if (!reader) return;

      let done = false;
      let buffer = "";
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          buffer = buffer.replace(/\r\n/g, "\n");
          let eventEndIndex;
          while ((eventEndIndex = buffer.indexOf("\n\n")) >= 0) {
            const eventStr = buffer.slice(0, eventEndIndex);
            buffer = buffer.slice(eventEndIndex + 2);
            
            const dataLines = eventStr.split("\n").filter(line => line.startsWith("data: ")).map(line => line.replace("data: ", ""));
            const dataStr = dataLines.join("\n").trim();
            
            if (dataStr === "[DONE]") continue;
            if (!dataStr) continue;
            
            try {
              const data = JSON.parse(dataStr);
              const content = data.choices[0]?.delta?.content;
              if (content) {
                yield content;
              }
            } catch (e) {
              console.error("Error parsing SSE JSON", e, "Data:", dataStr);
            }
          }
        }
      }
    } catch (error) {
      console.error("Firecloud API Stream Error:", error);
      yield "An error occurred while communicating with the Firecloud API.";
    }
    return;
  }

  if (selectedModel === "openai/gpt-oss-120b:free" || selectedModel === "liquid/lfm-2.5-1.2b-thinking:free" || selectedModel === "meta-llama/llama-3.2-3b-instruct:free") {
    if (!openRouterKey) {
      yield "Please set your OpenRouter API Key in the Profile & Settings modal to use this model.";
      return;
    }

    const orMessages = messages.map(m => {
      const content = m.attachments && m.attachments.length > 0
        ? [
            { type: "text", text: m.content },
            ...m.attachments.map(a => ({
              type: "image_url",
              image_url: { url: `data:${a.type};base64,${a.data}` }
            }))
          ]
        : m.content;

      return {
        role: m.role === "assistant" ? "assistant" : "user",
        content: content
      };
    });

    orMessages.unshift({
      role: "system",
      content: personalizedInstruction
    });

    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${openRouterKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": window.location.origin,
          "X-Title": "Aetherius AI"
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: orMessages,
          stream: true
        })
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("PERMISSION_DENIED");
        }
        const err = await response.text();
        yield `Error from OpenRouter: ${response.status} ${err}`;
        return;
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");
      if (!reader) return;

      let done = false;
      let buffer = "";
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          buffer = buffer.replace(/\r\n/g, "\n");
          let eventEndIndex;
          while ((eventEndIndex = buffer.indexOf("\n\n")) >= 0) {
            const eventStr = buffer.slice(0, eventEndIndex);
            buffer = buffer.slice(eventEndIndex + 2);
            
            const dataLines = eventStr.split("\n").filter(line => line.startsWith("data: ")).map(line => line.replace("data: ", ""));
            const dataStr = dataLines.join("\n").trim();
            
            if (dataStr === "[DONE]") continue;
            if (!dataStr) continue;
            
            try {
              const data = JSON.parse(dataStr);
              const content = data.choices[0]?.delta?.content;
              if (content) {
                yield content;
              }
            } catch (e) {
              console.error("Error parsing SSE JSON", e, "Data:", dataStr);
            }
          }
        }
      }
    } catch (error) {
      console.error("OpenRouter API Stream Error:", error);
      yield "An error occurred while communicating with the OpenRouter API.";
    }
    return;
  }

  const contents = messages.map(m => {
    const parts: any[] = [{ text: m.content }];
    
    if (m.attachments) {
      m.attachments.forEach(attachment => {
        parts.push({
          inlineData: {
            mimeType: attachment.type,
            data: attachment.data
          }
        });
      });
    }

    return {
      role: m.role === "user" ? "user" : "model",
      parts
    };
  });

  try {
    if (selectedModel === "veo-3.1-fast-generate-preview") {
      yield "Generating video with Veo 3... This may take a few minutes.\n\n";
      const prompt = lastMessage.content;
      let imageObj;
      if (lastMessage.attachments && lastMessage.attachments.length > 0) {
        imageObj = {
          imageBytes: lastMessage.attachments[0].data,
          mimeType: lastMessage.attachments[0].type
        };
      }
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt || "A beautiful landscape",
        ...(imageObj ? { image: imageObj } : {}),
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });
      
      let attempts = 0;
      while (!operation.done && attempts < 30) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({operation: operation});
        yield ". ";
        attempts++;
      }
      
      if (operation.done) {
        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (downloadLink) {
          yield `\n\nVideo generated successfully! [Download/View Video](${downloadLink})`;
        } else {
          yield "\n\nFailed to generate video.";
        }
      } else {
        yield "\n\nVideo generation is taking longer than expected. Please check your Google Cloud Console for the result.";
      }
      return;
    }

    if (selectedModel === "gemini-3-pro-image-preview" || selectedModel === "gemini-3.1-flash-image-preview") {
      yield "Generating image...\n\n";
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        config: {
          imageConfig: {
            aspectRatio: "1:1",
            imageSize: "1K"
          }
        }
      });
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          yield `![Generated Image](${imageUrl})\n`;
        } else if (part.text) {
          yield part.text;
        }
      }
      return;
    }

    if (selectedModel === "gemini-2.5-flash-preview-tts") {
      yield "Generating speech...\n\n";
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" }
            }
          }
        }
      });
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioUrl = `data:audio/wav;base64,${base64Audio}`;
        yield `\n[Listen to Generated Audio](${audioUrl})\n`;
      } else {
        yield "Failed to generate audio.";
      }
      return;
    }

    const config: any = {
      systemInstruction: personalizedInstruction,
      tools: [{ googleSearch: {} }],
    };

    if (selectedModel === "gemini-3.1-pro-preview") {
      config.thinkingConfig = { thinkingLevel: "HIGH" };
    }

    const response = await ai.models.generateContentStream({
      model: selectedModel,
      contents,
      config,
    });

    let sources: { uri: string; title: string }[] = [];

    for await (const chunk of response) {
      const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (groundingChunks) {
        groundingChunks.forEach((c: any) => {
          if (c.web?.uri && c.web?.title && !sources.some(s => s.uri === c.web.uri)) {
            sources.push({ uri: c.web.uri, title: c.web.title });
          }
        });
      }
      if (chunk.text) {
        yield chunk.text;
      }
    }

    if (sources.length > 0) {
      const sourcesText = "\n\n**Sources:**\n" + sources.map(s => `- [${s.title}](${s.uri})`).join("\n");
      yield sourcesText;
    }
  } catch (error: any) {
    console.error("Gemini API Stream Error:", error);
    if (error.message?.includes("PERMISSION_DENIED") || error.status === 403 || error.status === "PERMISSION_DENIED") {
      throw new Error("PERMISSION_DENIED");
    }
    throw new Error("An error occurred while communicating with the AI.");
  }
}
