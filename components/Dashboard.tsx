import React, { useEffect, useState } from 'react';
import { Task } from '../types';
import { getTasks, updateTaskStatus, deleteTask, updateTask } from '../services/taskService';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { CheckCircle, Circle, Trash2, Calendar, Clock, Users, Briefcase, Pencil, X, Save } from 'lucide-react';

interface DashboardProps {
  refreshTrigger: number;
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

type EditFormState = Partial<Omit<Task, 'stakeholders'>> & { stakeholders?: string | string[] };

const Dashboard: React.FC<DashboardProps> = ({ refreshTrigger }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>({});

  useEffect(() => {
    setTasks(getTasks().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  }, [refreshTrigger]);

  const toggleStatus = (id: string, current: 'pending' | 'completed') => {
    updateTaskStatus(id, current === 'pending' ? 'completed' : 'pending');
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: current === 'pending' ? 'completed' : 'pending' } : t));
  };

  const remove = (id: string) => {
    if (confirm('确定要删除这个任务吗？')) {
        deleteTask(id);
        setTasks(prev => prev.filter(t => t.id !== id));
    }
  };

  const startEdit = (task: Task) => {
      setEditingId(task.id);
      setEditForm({ ...task });
  };

  const cancelEdit = () => {
      setEditingId(null);
      setEditForm({});
  };

  const saveEdit = (id: string) => {
      if (!editForm.action || !editForm.project) return;
      
      const stakeholders = typeof editForm.stakeholders === 'string' 
            ? editForm.stakeholders.split(',').map((s: string) => s.trim()) 
            : editForm.stakeholders;

      updateTask(id, {
          action: editForm.action,
          project: editForm.project,
          date: editForm.date,
          time: editForm.time,
          stakeholders: stakeholders
      });

      setTasks(getTasks().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      setEditingId(null);
      setEditForm({});
  };

  // Prepare Chart Data
  const projectData = Object.entries(tasks.reduce((acc, curr) => {
    acc[curr.project] = (acc[curr.project] || 0) + 1;
    return acc;
  }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }));

  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const pendingCount = tasks.length - completedCount;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      {/* Left Column: Stats */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-4">今日工作概览</h2>
          <div className="h-64 w-full">
             {projectData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={projectData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {projectData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
             ) : (
                <div className="flex items-center justify-center h-full text-gray-400">暂无数据</div>
             )}
          </div>
          <div className="flex justify-between mt-4 text-center">
             <div>
                <p className="text-2xl font-bold text-emerald-500">{completedCount}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wide">已完成</p>
             </div>
             <div>
                <p className="text-2xl font-bold text-indigo-500">{tasks.length}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wide">总任务</p>
             </div>
             <div>
                <p className="text-2xl font-bold text-amber-500">{pendingCount}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wide">待处理</p>
             </div>
          </div>
        </div>
      </div>

      {/* Right Column: Task List */}
      <div className="lg:col-span-2 space-y-4">
        <h2 className="text-xl font-bold text-gray-800 mb-2">我的任务</h2>
        {tasks.length === 0 && (
            <div className="bg-white p-12 rounded-2xl shadow-sm border border-dashed border-gray-200 text-center">
                <p className="text-gray-400">点击右下角麦克风，添加您的第一个任务！</p>
            </div>
        )}
        {tasks.map((task) => (
          <div key={task.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 transition-all hover:shadow-md flex items-start justify-between group">
            
            {editingId === task.id ? (
                // EDIT MODE
                <div className="flex-1 space-y-3">
                     <div className="flex flex-col gap-2">
                         <input 
                            type="text" 
                            className="w-full text-lg font-semibold border-b border-gray-300 focus:outline-none focus:border-indigo-500 p-1"
                            value={editForm.action || ''} 
                            onChange={e => setEditForm({...editForm, action: e.target.value})}
                            placeholder="任务描述"
                        />
                     </div>
                     <div className="grid grid-cols-2 gap-3">
                         <div className="flex items-center gap-2">
                             <Briefcase size={14} className="text-indigo-500" />
                             <input 
                                className="bg-gray-50 px-2 py-1 rounded-md w-full text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                value={editForm.project || ''}
                                onChange={e => setEditForm({...editForm, project: e.target.value})}
                                placeholder="项目"
                             />
                         </div>
                         <div className="flex items-center gap-2">
                             <Calendar size={14} className="text-orange-500" />
                             <input 
                                type="date"
                                className="bg-gray-50 px-2 py-1 rounded-md w-full text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                value={editForm.date || ''}
                                onChange={e => setEditForm({...editForm, date: e.target.value})}
                             />
                         </div>
                         <div className="flex items-center gap-2">
                             <Clock size={14} className="text-blue-500" />
                             <input 
                                type="time"
                                className="bg-gray-50 px-2 py-1 rounded-md w-full text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                value={editForm.time || ''}
                                onChange={e => setEditForm({...editForm, time: e.target.value})}
                             />
                         </div>
                         <div className="flex items-center gap-2">
                             <Users size={14} className="text-pink-500" />
                             <input 
                                className="bg-gray-50 px-2 py-1 rounded-md w-full text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                value={Array.isArray(editForm.stakeholders) ? editForm.stakeholders.join(', ') : (editForm.stakeholders || '')}
                                onChange={e => setEditForm({...editForm, stakeholders: e.target.value})}
                                placeholder="相关人 (用逗号分隔)"
                             />
                         </div>
                     </div>
                     <div className="flex gap-2 justify-end mt-2">
                         <button onClick={() => saveEdit(task.id)} className="flex items-center gap-1 bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 text-sm">
                             <Save size={14} /> 保存
                         </button>
                         <button onClick={cancelEdit} className="flex items-center gap-1 bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-300 text-sm">
                             <X size={14} /> 取消
                         </button>
                     </div>
                </div>
            ) : (
                // VIEW MODE
                <>
                <div className="flex items-start gap-4 flex-1">
                <button 
                    onClick={() => toggleStatus(task.id, task.status)}
                    className={`mt-1 transition-colors ${task.status === 'completed' ? 'text-emerald-500' : 'text-gray-300 hover:text-emerald-500'}`}
                >
                    {task.status === 'completed' ? <CheckCircle size={24} /> : <Circle size={24} />}
                </button>
                
                <div className="flex-1">
                    <h3 className={`text-lg font-semibold ${task.status === 'completed' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                    {task.action}
                    </h3>
                    
                    <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-500">
                    <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                        <Briefcase size={14} className="text-indigo-500" />
                        <span>{task.project}</span>
                    </div>
                    <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                        <Calendar size={14} className="text-orange-500" />
                        <span>{task.date}</span>
                    </div>
                    <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                        <Clock size={14} className="text-blue-500" />
                        <span>{task.time}</span>
                    </div>
                    {task.stakeholders.length > 0 && (
                        <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                            <Users size={14} className="text-pink-500" />
                            <span>{task.stakeholders.join(', ')}</span>
                        </div>
                    )}
                    </div>
                </div>
                </div>

                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => startEdit(task)} className="text-gray-300 hover:text-indigo-500 p-1">
                        <Pencil size={18} />
                    </button>
                    <button onClick={() => remove(task.id)} className="text-gray-300 hover:text-red-500 p-1">
                        <Trash2 size={18} />
                    </button>
                </div>
                </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;