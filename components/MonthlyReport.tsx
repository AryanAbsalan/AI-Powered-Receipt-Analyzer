
import React from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ScatterChart,
  Scatter,
  ZAxis
} from 'recharts';
import { AggregatedStats } from '../types/types';

const MonthlyReport: React.FC<{ stats: AggregatedStats }> = ({ stats }) => {
  // Fix: Explicitly type the [month, data] tuple to resolve 'unknown' spread and access errors.
  const monthlyArray = Object.entries(stats.monthlyData)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, data]: [string, any]) => ({
      month,
      displayMonth: new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      ...data
    }));

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold mb-6 text-slate-800">Dietary Health Trend</h3>
        <p className="text-sm text-slate-500 mb-6">Estimated health score based on fresh produce vs. processed snacks ratio.</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyArray}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="displayMonth" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
              />
              <Line 
                type="monotone" 
                dataKey="healthScore" 
                stroke="#10b981" 
                strokeWidth={3} 
                dot={{ r: 6, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {monthlyArray.map((m, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h4 className="font-bold text-slate-800 mb-4">{m.displayMonth}</h4>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Total Items</span>
                <span className="font-bold text-slate-900">{m.totalItems}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Health Index</span>
                <span className={`font-bold px-2 py-0.5 rounded-full text-xs ${
                  m.healthScore > 70 ? 'bg-emerald-100 text-emerald-700' : 
                  m.healthScore > 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                }`}>
                  {Math.round(m.healthScore)} / 100
                </span>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-50">
                <p className="text-xs font-bold text-slate-400 uppercase mb-2">Category Distribution</p>
                <div className="space-y-2">
                  {Object.entries(m.categories)
                    .sort((a,b) => b[1] - (a[1] as number))
                    .slice(0, 3)
                    .map(([cat, count]) => (
                      <div key={cat} className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full">
                          <div 
                            className="bg-emerald-500 h-full rounded-full" 
                            style={{ width: `${((count as number) / m.totalItems) * 100}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-600 w-24 truncate">{cat}</span>
                      </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MonthlyReport;
