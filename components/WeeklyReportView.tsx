import React, { useEffect, useState } from 'react';
import { getTasks } from '../services/taskService';
import { generateWeeklyReport } from '../services/reportService';
import { WeeklyReport } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2 } from 'lucide-react';

const WeeklyReportView: React.FC = () => {
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const tasks = getTasks();
        if (tasks.length === 0) {
            setError("暂无任务，无法生成报表。");
            setLoading(false);
            return;
        }
        const data = await generateWeeklyReport(tasks);
        setReport(data);
      } catch (e) {
        setError("生成报表失败，请检查网络或API设置。");
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Loader2 className="animate-spin text-indigo-600 mb-4" size={48} />
        <p className="text-gray-500 animate-pulse">Gemini 正在为您分析周报...</p>
      </div>
    );
  }

  if (error) {
    return (
        <div className="p-8 text-center bg-red-50 rounded-xl text-red-600">
            {error}
        </div>
    )
  }

  if (!report) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-8 text-white shadow-lg">
        <h2 className="text-3xl font-bold mb-2">周报摘要</h2>
        <p className="opacity-90">统计周次: {report.weekStart}</p>
        <div className="mt-6 p-4 bg-white/10 backdrop-blur-sm rounded-xl">
            <p className="text-lg leading-relaxed">{report.summary}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-gray-500 text-sm uppercase font-semibold mb-2">效率评分</h3>
            <div className="flex items-end gap-2">
                <span className="text-5xl font-bold text-gray-900">
                    {report.totalTasks > 0 ? Math.round((report.completedTasks / report.totalTasks) * 100) : 0}%
                </span>
                <span className="text-gray-400 mb-2">完成率</span>
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full mt-4 overflow-hidden">
                <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-1000" 
                    style={{width: `${report.totalTasks > 0 ? (report.completedTasks / report.totalTasks) * 100 : 0}%`}}
                ></div>
            </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
             <h3 className="text-gray-500 text-sm uppercase font-semibold mb-4">项目分布</h3>
             <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.projectBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{fontSize: 12}} />
                        <YAxis hide />
                        <Tooltip 
                            cursor={{fill: '#f3f4f6'}}
                            contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                        />
                        <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
             </div>
        </div>
      </div>
    </div>
  );
};

export default WeeklyReportView;