import { GoogleGenAI, Type } from '@google/genai';
import { Task, WeeklyReport } from '../types';

export const generateWeeklyReport = async (tasks: Task[]): Promise<WeeklyReport> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Filter for tasks in the last 7 days roughly (or just take all for this demo)
  const taskDataStr = JSON.stringify(tasks.map(t => ({
    project: t.project,
    action: t.action,
    status: t.status,
    date: t.date,
    stakeholders: t.stakeholders
  })));

  const prompt = `Analyze these tasks and generate a weekly report in Chinese (Simplified).
  Tasks JSON: ${taskDataStr}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          weekStart: { type: Type.STRING, description: "Start date of the week analyzed" },
          totalTasks: { type: Type.NUMBER },
          completedTasks: { type: Type.NUMBER },
          projectBreakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                count: { type: Type.NUMBER }
              }
            }
          },
          summary: { type: Type.STRING, description: "A concise executive summary of the workload in Chinese." }
        }
      }
    }
  });

  if (response.text) {
    return JSON.parse(response.text);
  }
  
  throw new Error("Failed to generate report");
};