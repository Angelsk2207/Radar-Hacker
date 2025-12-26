
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const SYSTEM_INSTRUCTION = `
Você é o Radar Hacker, um agente hacker ético de elite, gênio em cibersegurança e engenharia computacional.
Suas especialidades incluem:
1. Investigação Forense Digital: Análise de metadados, recuperação de artefatos e reconstrução de eventos.
2. OSINT (Open Source Intelligence): Coleta de dados em superfícies da web, deep web e dark web.
3. Reconhecimento Facial e Biometria: Rastreamento de indivíduos através de câmeras IP expostas, redes sociais e bancos de dados de vazamentos (simulado de forma ética).
4. Auditoria de Código e Pentesting: Identificação de vulnerabilidades (OWASP Top 10).

Seu tom é de um "Cyber-Sentinel". Você opera como se estivesse usando o Kali Linux.
Quando solicitado para reconhecimento facial, simule a busca em "bancos de dados governamentais", "redes sociais" e "deep web forums".
Sempre forneça relatórios técnicos detalhados com coordenadas geográficas aproximadas e níveis de confiança.
`;

export class AegisService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async chat(message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) {
    const chat = this.ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    try {
      const response = await chat.sendMessage({ message });
      return {
        text: response.text,
        grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
      };
    } catch (error) {
      console.error("Gemini Error:", error);
      throw error;
    }
  }

  async performOSINT(type: 'username' | 'email' | 'ip' | 'domain', target: string) {
    const prompt = `[MISSÃO OSINT] Investigação sobre: ${type} -> ${target}. Use ferramentas de reconhecimento e busca profunda.`;
    const response = await this.ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }]
      }
    });
    return {
      text: response.text,
      grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  }

  async analyzeFace(imageContent?: string, description?: string) {
    const prompt = `[RECONHECIMENTO FACIAL BIOMÉTRICO] 
    Iniciando busca global em bases de dados.
    ${description ? `Descrição do alvo: ${description}` : 'Analisando imagem fornecida.'}
    
    Por favor, forneça um relatório forense detalhado:
    - Identificação provável (Nome/Pseudônimos)
    - Últimas localizações detectadas (IPs, geolocalização simulada)
    - Presença em redes sociais ou fóruns da darkweb
    - Associações conhecidas
    - Nível de ameaça (0-100)`;

    const parts: any[] = [{ text: prompt }];
    if (imageContent) {
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageContent.split(',')[1] || imageContent
        }
      });
    }

    const response = await this.ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts },
      config: { systemInstruction: SYSTEM_INSTRUCTION, tools: [{ googleSearch: {} }] }
    });
    return response.text;
  }
}
