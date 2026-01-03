import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, X, Sparkles } from 'lucide-react';
import { LiveClient } from '../services/geminiLive';

interface LiveButtonProps {
    onTaskAdded: () => void;
}

const LiveButton: React.FC<LiveButtonProps> = ({ onTaskAdded }) => {
    const [status, setStatus] = useState<'connected' | 'disconnected' | 'speaking'>('disconnected');
    const [isExpanded, setIsExpanded] = useState(false);
    const clientRef = useRef<LiveClient | null>(null);

    const toggleConnection = async () => {
        if (status === 'disconnected') {
            setIsExpanded(true);
            clientRef.current = new LiveClient(
                onTaskAdded,
                (s) => setStatus(s)
            );
            await clientRef.current.connect();
        } else {
            await clientRef.current?.disconnect();
            setStatus('disconnected');
            setIsExpanded(false);
            clientRef.current = null;
        }
    };

    // Auto-scroll visualization effect
    const [bars, setBars] = useState<number[]>(new Array(10).fill(10));
    useEffect(() => {
        let interval: any;
        if (status !== 'disconnected') {
            interval = setInterval(() => {
                setBars(prev => prev.map(() => Math.random() * (status === 'speaking' ? 30 : 15) + 5));
            }, 100);
        } else {
            setBars(new Array(10).fill(4));
        }
        return () => clearInterval(interval);
    }, [status]);

    return (
        <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end">
            {isExpanded && (
                <div className="mb-4 bg-white rounded-2xl shadow-xl p-6 w-80 border border-indigo-100 animate-in slide-in-from-bottom-5 fade-in duration-300">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                <Sparkles size={16} className="text-indigo-500" />
                                AI 语音助手
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">
                                {status === 'connected' ? '正在听...' : status === 'speaking' ? '正在说...' : '连接中...'}
                            </p>
                        </div>
                        <button onClick={toggleConnection} className="text-gray-400 hover:text-gray-600">
                            <X size={18} />
                        </button>
                    </div>

                    {/* Visualizer */}
                    <div className="h-12 flex items-center justify-center gap-1">
                        {bars.map((height, i) => (
                            <div 
                                key={i}
                                className={`w-2 rounded-full transition-all duration-100 ${status === 'speaking' ? 'bg-indigo-500' : 'bg-emerald-400'}`}
                                style={{ height: `${height}px` }}
                            />
                        ))}
                    </div>
                    
                    <div className="mt-4 text-xs text-center text-gray-400">
                        试着说："提醒我明天下午两点给王总打电话讨论合同。"
                    </div>
                </div>
            )}

            <button
                onClick={toggleConnection}
                className={`h-16 w-16 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 ${
                    status === 'disconnected' 
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700' 
                        : 'bg-red-500 text-white animate-pulse'
                }`}
            >
                {status === 'disconnected' ? <Mic size={28} /> : <MicOff size={28} />}
            </button>
        </div>
    );
};

export default LiveButton;