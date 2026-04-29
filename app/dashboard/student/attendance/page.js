"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function StudentAttendance() {
  const { user } = useAuth();
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const startDate = `${month}-01`;
      const endDate = new Date(new Date(month).getFullYear(), new Date(month).getMonth() + 1, 0)
        .toISOString()
        .split("T")[0];

      const { data, error } = await supabase
        .from("attendance")
        .select("date, status")
        .eq("student_id", user.id)
        .gte("date", startDate)
        .lte("date", endDate)
        .order("date");

      if (error) {
        console.error(error);
        setAttendanceData([]);
      } else {
        setAttendanceData(data || []);
      }
      setLoading(false);
    };

    fetchData();
  }, [month, user]);

  const totalDays = attendanceData.length;
  const presentDays = attendanceData.filter((a) => a.status === "present").length;
  const absentDays = attendanceData.filter((a) => a.status === "absent").length;
  const lateDays = attendanceData.filter((a) => a.status === "late").length;
  const leaveDays = attendanceData.filter((a) => a.status === "leave").length;
  const percentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

  // Build calendar data for the month
  const firstDay = new Date(`${month}-01`);
  const lastDay = new Date(firstDay.getFullYear(), firstDay.getMonth() + 1, 0);
  const daysInMonth = lastDay.getDate();

  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const dateStr = `${month}-${String(i + 1).padStart(2, "0")}`;
    const record = attendanceData.find((a) => a.date === dateStr);
    return { date: dateStr, status: record ? record.status : "nodata" };
  });

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-white mb-2 font-[family-name:var(--font-display)]">
        My Attendance
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">
        Month:{" "}
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 ml-2"
        />
      </p>

      {/* Big percentage */}
      <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-6 mb-6 text-center">
        <p className="text-gold-200/60 text-sm">Attendance</p>
        <p className="text-5xl font-bold text-gold-400">{percentage}%</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Stat label="Present" value={presentDays} color="text-green-400" />
        <Stat label="Absent" value={absentDays} color="text-red-400" />
        <Stat label="Late" value={lateDays} color="text-yellow-400" />
        <Stat label="Leave" value={leaveDays} color="text-blue-400" />
      </div>

      {/* Calendar grid */}
      <h3 className="text-lg font-semibold text-white mb-3">Daily View</h3>
      <div className="grid grid-cols-7 gap-2">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="text-center text-gold-400 text-xs font-semibold">{d}</div>
        ))}
        {/* Empty cells for starting day */}
        {Array.from({ length: firstDay.getDay() }, (_, i) => (
          <div key={`empty-${i}`} />
        ))}
        {calendarDays.map((day) => {
          const colorMap = {
            present: "bg-green-900/30 text-green-400",
            absent: "bg-red-900/30 text-red-400",
            late: "bg-yellow-900/30 text-yellow-400",
            leave: "bg-blue-900/30 text-blue-400",
            nodata: "bg-royal-800 text-gold-200/30",
          };
          const colorClass = colorMap[day.status] || colorMap.nodata;
          const dayNum = parseInt(day.date.split("-")[2]);
          return (
            <div
              key={day.date}
              className={`rounded-lg p-2 text-center text-sm font-medium ${colorClass}`}
            >
              {dayNum}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className="bg-royal-900/30 border border-white/10 rounded-xl p-4 text-center">
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      <p className="text-gold-200/60 text-xs mt-1">{label}</p>
    </div>
  );
}