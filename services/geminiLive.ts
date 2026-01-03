import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { createPcmBlob, decode, decodeAudioData } from './audioUtils';
import { saveTask } from './taskService';

// Function Declaration for the model to call
const addTaskTool: FunctionDeclaration = {
  name: 'addTask',
  parameters: {
    type: Type.OBJECT,
    description: 'Add a new task to the list based on user input.',
    properties: {
      action: { type: Type.STRING, description: 'The specific action to perform (e.g., "Draft email", "Call John").' },
      date: { type: Type.STRING, description: 'The date for the task in YYYY-MM-DD format. If today, use today\'s date.' },
      time: { type: Type.STRING, description: 'The time for the task in HH:mm format (24hr).' },
      stakeholders: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'People or teams involved.' },
      project: { type: Type.STRING, description: 'The project this task belongs to.' },
    },
    required: ['action', 'project'],
  },
};

export class LiveClient {
  private ai: GoogleGenAI;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private inputNode: GainNode | null = null;
  private outputNode: GainNode | null = null;
  private sources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private sessionPromise: Promise<any> | null = null;
  private stream: MediaStream | null = null;
  private onTaskAdded: () => void;
  private onStatusChange: (status: 'connected' | 'disconnected' | 'speaking') => void;

  constructor(onTaskAdded: () => void, onStatusChange: (status: 'connected' | 'disconnected' | 'speaking') => void) {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    this.onTaskAdded = onTaskAdded;
    this.onStatusChange = onStatusChange;
  }

  async connect() {
    this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    
    this.inputNode = this.inputAudioContext.createGain();
    this.outputNode = this.outputAudioContext.createGain();
    this.outputNode.connect(this.outputAudioContext.destination);

    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    this.sessionPromise = this.ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onopen: () => {
          this.onStatusChange('connected');
          this.startAudioInput();
        },
        onmessage: (msg) => this.handleMessage(msg),
        onclose: () => this.onStatusChange('disconnected'),
        onerror: (err) => {
          console.error("Live API Error:", err);
          this.onStatusChange('disconnected');
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        tools: [{ functionDeclarations: [addTaskTool] }],
        systemInstruction: `你是一个高效的中文个人行政助理。
        你的工作是倾听用户描述他们一天的安排或任务，并将其整理归纳。
        当你识别到一个任务时，必须使用 'addTask' 工具。
        如果项目归属或具体时间缺失，可以简短地询问澄清，或者根据上下文推断。
        请用中文简短、专业、友好地与用户交流。`,
      }
    });
  }

  private startAudioInput() {
    if (!this.inputAudioContext || !this.stream) return;

    const source = this.inputAudioContext.createMediaStreamSource(this.stream);
    const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
    
    scriptProcessor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob = createPcmBlob(inputData);
      
      this.sessionPromise?.then(session => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    source.connect(scriptProcessor);
    scriptProcessor.connect(this.inputAudioContext.destination);
  }

  private async handleMessage(message: LiveServerMessage) {
    // Handle Audio Output
    const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
    if (base64Audio && this.outputAudioContext && this.outputNode) {
        this.onStatusChange('speaking');
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        
        const audioBuffer = await decodeAudioData(
            decode(base64Audio),
            this.outputAudioContext,
            24000,
            1
        );
        
        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputNode);
        source.addEventListener('ended', () => {
            this.sources.delete(source);
            if (this.sources.size === 0) {
                 this.onStatusChange('connected'); // Back to listening/idle
            }
        });
        
        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;
        this.sources.add(source);
    }

    // Handle Interruption
    if (message.serverContent?.interrupted) {
      this.sources.forEach(s => s.stop());
      this.sources.clear();
      this.nextStartTime = 0;
      this.onStatusChange('connected');
    }

    // Handle Function Calls
    if (message.toolCall) {
        for (const fc of message.toolCall.functionCalls) {
            if (fc.name === 'addTask') {
                const args: any = fc.args;
                // Add the task locally
                saveTask({
                    action: args.action,
                    date: args.date || new Date().toISOString().split('T')[0],
                    time: args.time || '09:00',
                    stakeholders: args.stakeholders || [],
                    project: args.project || '杂项', // Default to "Misc" in Chinese
                });
                
                // Notify UI
                this.onTaskAdded();

                // Respond to model
                this.sessionPromise?.then(session => {
                    session.sendToolResponse({
                        functionResponses: {
                            id: fc.id,
                            name: fc.name,
                            response: { result: "Task added successfully" }
                        }
                    });
                });
            }
        }
    }
  }

  async disconnect() {
    if (this.sessionPromise) {
        const session = await this.sessionPromise;
        session.close();
    }
    
    this.stream?.getTracks().forEach(t => t.stop());
    this.inputAudioContext?.close();
    this.outputAudioContext?.close();
    
    this.sources.forEach(s => s.stop());
    this.sources.clear();
  }
}