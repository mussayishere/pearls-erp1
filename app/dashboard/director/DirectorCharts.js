"use client";

import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

export function RevenueChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-white/30 text-sm">
        No finance data yet — add entries in Finance
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
          </linearGradient>
          <linearGradient id="ge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <XAxis dataKey="month" tick={{fill:"#ffffff50",fontSize:12}} axisLine={false} tickLine={false}/>
        <YAxis tick={{fill:"#ffffff50",fontSize:11}} axisLine={false} tickLine={false} tickFormatter={(v)=>`${(v/1000).toFixed(0)}k`}/>
        <Tooltip contentStyle={{background:"#0A1A4A",border:"1px solid rgba(255,255,255,0.1)",borderRadius:12,color:"#fff"}}/>
        <Area type="monotone" dataKey="income"  stroke="#10b981" fill="url(#gi)" strokeWidth={2} name="Income"/>
        <Area type="monotone" dataKey="expense" stroke="#ef4444" fill="url(#ge)" strokeWidth={2} name="Expense"/>
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function InstitutionPieChart({ institutions }) {
  if (!institutions || !institutions.some(i => i.students > 0)) {
    return (
      <div className="h-[220px] flex items-center justify-center text-white/30 text-sm">
        No students enrolled yet
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={institutions.map(i => ({ name: i.name, value: i.students }))}
          cx="50%" cy="50%"
          innerRadius={55} outerRadius={85}
          paddingAngle={3} dataKey="value"
        >
          {institutions.map((inst, i) => <Cell key={i} fill={inst.color}/>)}
        </Pie>
        <Tooltip contentStyle={{background:"#0A1A4A",border:"1px solid rgba(255,255,255,0.1)",borderRadius:12,color:"#fff"}}/>
        <Legend formatter={(v) => <span className="text-white/60 text-xs">{v}</span>}/>
      </PieChart>
    </ResponsiveContainer>
  );
}
