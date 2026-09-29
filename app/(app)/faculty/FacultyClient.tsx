"use client";

import { useState } from "react";
import {
  Users,
  AlertCircle,
  CheckCircle2,
  Download,
  Search,
  LayoutDashboard,
  Target,
  Plus,
  Copy,
  Check,
  School,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface TeacherClass {
  id: string;
  name: string;
  join_code: string;
  created_at: string;
}

interface FacultyClientProps {
  isDev: boolean;
  profile: any;
  teacherClasses: TeacherClass[];
  enrollments: any[];
  progress: any[];
  quests: any[];
}

export function FacultyClient({
  isDev,
  profile,
  teacherClasses = [],
  enrollments = [],
  progress = [],
  quests = [],
}: FacultyClientProps) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState<string>(
    teacherClasses[0]?.id || ""
  );
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  // Create class form state
  const [isCreatingClass, setIsCreatingClass] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [isSubmittingClass, setIsSubmittingClass] = useState(false);
  const [classCreateError, setClassCreateError] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const activeClass =
    teacherClasses.find((c) => c.id === selectedClassId) ||
    teacherClasses[0];

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;

    setIsSubmittingClass(true);
    setClassCreateError("");

    try {
      const res = await fetch("/api/faculty/create-class", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newClassName.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create class.");
      }

      setNewClassName("");
      setIsCreatingClass(false);
      router.refresh();
    } catch (err: any) {
      setClassCreateError(err.message || "Failed to create class.");
    } finally {
      setIsSubmittingClass(false);
    }
  };

  const copyJoinCode = () => {
    if (!activeClass) return;
    navigator.clipboard.writeText(activeClass.join_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const toggleTeacherRole = async () => {
    const supabase = createClient();
    const newRole = profile?.role === "teacher" ? "student" : "teacher";
    await supabase.from("profiles").update({ role: newRole }).eq("id", profile.id);
    router.refresh();
  };

  // Filter enrollments to the active class
  const classEnrollments = activeClass
    ? enrollments.filter((e: any) => e.class_id === activeClass.id)
    : [];

  const totalEnrolled = classEnrollments.length;
  const totalQuests = quests.length;

  let totalSolved = 0;
  let needsAttentionCount = 0;

  const roster = classEnrollments.map((e: any) => {
    const p = e.profiles || {};
    const userProgress = progress.filter((pr: any) => pr.user_id === e.user_id);
    const completed = userProgress.filter((pr: any) => pr.status === "completed");
    const inProgress = userProgress.find((pr: any) => pr.status === "in_progress");

    totalSolved += completed.length;

    let status = "On Track";
    if (completed.length === totalQuests && totalQuests > 0) {
      status = "Completed";
    } else if (inProgress) {
      const daysStuck =
        (new Date().getTime() - new Date(inProgress.created_at).getTime()) /
        (1000 * 3600 * 24);
      if (daysStuck > 3) {
        status = "Stuck";
        needsAttentionCount++;
      }
    }

    const currentQuestObj = quests.find(
      (q: any) => q.id === inProgress?.quest_id
    );

    return {
      id: p.id,
      name: p.display_name || p.username || "Unknown",
      handle: p.username || "unknown",
      completedCount: completed.length,
      currentQuest: currentQuestObj
        ? currentQuestObj.title
        : completed.length === totalQuests
        ? "All Done"
        : "None",
      xp: p.total_xp || 0,
      streak: p.streak_count || 0,
      lastActive: p.created_at
        ? new Date(p.created_at).toLocaleDateString()
        : "Never",
      status,
    };
  });

  const avgCompletionRate =
    totalEnrolled > 0 && totalQuests > 0
      ? Math.round((totalSolved / (totalEnrolled * totalQuests)) * 100)
      : 0;

  // Module Analytics
  const modulesMap = new Map<string, any>();
  quests.forEach((q: any) => {
    const mod = q.module || "Unassigned";
    if (!modulesMap.has(mod)) modulesMap.set(mod, { quests: 0, completions: 0 });
    modulesMap.get(mod).quests++;
  });

  const questCompletions = new Map<string, number>();
  progress.forEach((pr: any) => {
    if (pr.status === "completed") {
      const q = quests.find((qu: any) => qu.id === pr.quest_id);
      if (q) {
        const mod = q.module || "Unassigned";
        if (modulesMap.has(mod)) modulesMap.get(mod).completions++;
        questCompletions.set(q.id, (questCompletions.get(q.id) || 0) + 1);
      }
    }
  });

  let chokePoint = { title: "N/A", completions: totalEnrolled + 1 };
  quests.forEach((q: any) => {
    const comps = questCompletions.get(q.id) || 0;
    if (comps < chokePoint.completions) {
      chokePoint = { title: q.title, completions: comps };
    }
  });

  const filteredRoster = roster.filter((stu: any) => {
    const matchesSearch =
      stu.name.toLowerCase().includes(search.toLowerCase()) ||
      stu.handle.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === "All" || stu.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const exportCSV = () => {
    const header =
      "Student Name,Handle,Quests Completed,Total XP,Last Active,Final Grade Percentage\n";
    const rows = roster
      .map((stu: any) => {
        const grade =
          totalQuests > 0
            ? Math.round((stu.completedCount / totalQuests) * 100)
            : 0;
        return `"${stu.name}","${stu.handle}",${stu.completedCount},${stu.xp},"${stu.lastActive}",${grade}%`;
      })
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const sanitizedTitle = (activeClass?.name || "gradebook")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "_");
    a.download = `${sanitizedTitle}_gradebook.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12]">
      {/* Dev Banner */}
      {isDev && (
        <div className="bg-[#FFC94D] text-black px-4 py-2 text-xs font-mono font-bold flex justify-between items-center">
          <span>Viewing in Dev Mode (Role: {profile?.role})</span>
          <button
            onClick={toggleTeacherRole}
            className="border border-black px-2 py-0.5 hover:bg-black hover:text-[#FFC94D] transition-colors"
          >
            Toggle Role to {profile?.role === "teacher" ? "Student" : "Teacher"}
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 min-h-14 py-2 px-6 border-b-2 border-[#262B38] bg-[#12151C] sticky top-0 z-10">
        <div className="flex items-center gap-4 flex-wrap">
          <h1 className="text-sm font-black uppercase tracking-widest text-[#00F0FF] flex items-center gap-2">
            <LayoutDashboard className="w-4 h-4" /> FACULTY PORTAL
            {activeClass && (
              <span className="text-white">· {activeClass.name}</span>
            )}
          </h1>

          {/* Class Selector if multiple classes */}
          {teacherClasses.length > 1 && (
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="bg-[#0B0D12] border-2 border-[#262B38] px-2 py-1 text-xs font-mono text-[#00F0FF] focus:border-[#00F0FF] focus:outline-none"
            >
              {teacherClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.join_code})
                </option>
              ))}
            </select>
          )}

          {/* Join Code Display */}
          {activeClass && (
            <div className="flex items-center gap-1.5 bg-[#0B0D12] border border-[#262B38] px-2.5 py-1">
              <span className="font-mono text-[10px] text-[#8A92A6] uppercase tracking-wider">
                JOIN CODE:
              </span>
              <span className="font-mono font-bold text-xs text-[#00FF66] tracking-widest">
                {activeClass.join_code}
              </span>
              <button
                onClick={copyJoinCode}
                title="Copy Join Code"
                className="ml-1 p-0.5 text-[#8A92A6] hover:text-white transition-colors"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-[#00FF66]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCreatingClass(!isCreatingClass)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-transparent text-[#00F0FF] font-mono font-bold text-xs uppercase tracking-wider border-2 border-[#00F0FF] hover:bg-[#00F0FF] hover:text-black transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> New Class
          </button>

          {teacherClasses.length > 0 && (
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-3 py-1.5 bg-[#00FF66] text-black font-black text-[10px] uppercase tracking-widest border-2 border-[#00FF66] hover:bg-transparent hover:text-[#00FF66] transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> EXPORT GRADEBOOK (CSV)
            </button>
          )}
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-8">
        {/* Create Class Banner/Form */}
        {isCreatingClass && (
          <form
            onSubmit={handleCreateClass}
            className="border-2 border-[#00F0FF] bg-[#12151C] p-6 shadow-[6px_6px_0px_0px_rgba(0,240,255,1)] flex flex-col md:flex-row items-stretch md:items-end gap-4"
          >
            <div className="flex-1">
              <label className="block font-mono text-xs uppercase tracking-widest text-[#00F0FF] mb-2">
                Class / Course Name
              </label>
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="e.g. Test 101 or CS 350: Advanced Flutter"
                className="w-full bg-[#0B0D12] border-2 border-[#262B38] px-4 py-2 font-mono text-sm text-white focus:border-[#00F0FF] focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isSubmittingClass}
                className="px-6 py-2 bg-[#00F0FF] text-black font-mono font-bold text-xs uppercase tracking-wider border-2 border-[#00F0FF] hover:bg-white hover:border-white transition-colors disabled:opacity-50"
              >
                {isSubmittingClass ? "Creating..." : "Save Class"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingClass(false);
                  setClassCreateError("");
                }}
                className="px-4 py-2 bg-transparent text-[#8A92A6] font-mono text-xs uppercase border-2 border-[#262B38] hover:text-white hover:border-[#8A92A6] transition-colors"
              >
                Cancel
              </button>
            </div>
            {classCreateError && (
              <p className="text-red-400 font-mono text-xs mt-2 md:mt-0 w-full">
                {classCreateError}
              </p>
            )}
          </form>
        )}

        {/* Empty State when Teacher Has Zero Classes */}
        {teacherClasses.length === 0 ? (
          <div className="border-2 border-[#262B38] bg-[#12151C] p-12 text-center max-w-xl mx-auto shadow-[8px_8px_0_0_#00F0FF] space-y-6">
            <div className="w-16 h-16 bg-[#00F0FF]/10 border-2 border-[#00F0FF] text-[#00F0FF] flex items-center justify-center mx-auto">
              <School className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-black uppercase text-white font-mono tracking-wider">
                Create Your First Class
              </h2>
              <p className="text-zinc-400 font-mono text-sm mt-2 leading-relaxed">
                Welcome to the Faculty Portal. Create a class to generate a
                unique 6-character join code for your students and unlock live
                progress tracking.
              </p>
            </div>

            <form onSubmit={handleCreateClass} className="space-y-4 pt-2">
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="e.g. Test 101 or CS 350: Mobile Apps"
                className="w-full bg-[#0B0D12] border-2 border-[#262B38] px-4 py-3 font-mono text-sm text-white focus:border-[#00F0FF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSubmittingClass}
                className="w-full py-3 bg-[#00F0FF] text-black font-mono font-bold text-sm uppercase tracking-wider border-2 border-[#00F0FF] hover:bg-white hover:border-white shadow-[4px_4px_0_0_#FFFFFF] transition-all disabled:opacity-50"
              >
                {isSubmittingClass ? "Creating Class..." : "Create Class"}
              </button>
              {classCreateError && (
                <p className="text-red-400 font-mono text-xs">{classCreateError}</p>
              )}
            </form>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="border-2 border-[#262B38] bg-[#12151C] p-5 shadow-[4px_4px_0_0_#00F0FF] flex flex-col gap-1 border-t-[#00F0FF]">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                  Total Enrolled
                </span>
                <div className="flex items-center gap-3">
                  <Users className="w-6 h-6 text-[#00F0FF]" />
                  <span className="font-mono font-black text-3xl text-[#E8EAF0]">
                    {totalEnrolled}
                  </span>
                </div>
              </div>

              <div className="border-2 border-[#262B38] bg-[#12151C] p-5 shadow-[4px_4px_0_0_#00FF66] flex flex-col gap-1 border-t-[#00FF66]">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                  Avg Completion
                </span>
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#00FF66]" />
                  <span className="font-mono font-black text-3xl text-[#E8EAF0]">
                    {avgCompletionRate}%
                  </span>
                </div>
              </div>

              <div className="border-2 border-[#262B38] bg-[#12151C] p-5 shadow-[4px_4px_0_0_#FF0055] flex flex-col gap-1 border-t-[#FF0055]">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#FF0055]">
                  Needs Attention
                </span>
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-6 h-6 text-[#FF0055]" />
                  <span className="font-mono font-black text-3xl text-[#E8EAF0]">
                    {needsAttentionCount}
                  </span>
                </div>
              </div>

              <div className="border-2 border-[#262B38] bg-[#12151C] p-5 shadow-[4px_4px_0_0_#FFC94D] flex flex-col gap-1 border-t-[#FFC94D]">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                  Quests Solved
                </span>
                <div className="flex items-center gap-3">
                  <Target className="w-6 h-6 text-[#FFC94D]" />
                  <span className="font-mono font-black text-3xl text-[#E8EAF0]">
                    {totalSolved}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Module Analytics */}
              <div className="lg:col-span-1 space-y-6">
                <div>
                  <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
                    Module Drop-off
                  </h2>
                  <div className="border-2 border-[#262B38] bg-[#12151C] p-5 space-y-4 shadow-[4px_4px_0_0_#262B38]">
                    {Array.from(modulesMap.entries()).map(([mod, stats]) => {
                      const pct =
                        totalEnrolled > 0 && stats.quests > 0
                          ? Math.round(
                              (stats.completions /
                                (totalEnrolled * stats.quests)) *
                                100
                            )
                          : 0;
                      return (
                        <div key={mod}>
                          <div className="flex justify-between font-mono text-[10px] mb-1">
                            <span className="text-[#E8EAF0] uppercase">
                              {mod}
                            </span>
                            <span className="text-[#00F0FF]">{pct}%</span>
                          </div>
                          <div className="h-2 border border-[#262B38] bg-[#0B0D12]">
                            <div
                              className="h-full bg-[#00F0FF]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
                    Choke Point
                  </h2>
                  <div className="border-2 border-[#FF0055] bg-[#FF0055]/5 p-5 shadow-[4px_4px_0_0_#FF0055]">
                    <p className="text-xs text-[#8A92A6] mb-1">
                      Lowest pass rate across cohort:
                    </p>
                    <p className="font-black text-sm text-[#FF0055] uppercase">
                      {chokePoint.title}
                    </p>
                    <p className="font-mono text-[10px] text-[#FF0055] mt-2">
                      Only {chokePoint.completions} completions
                    </p>
                  </div>
                </div>
              </div>

              {/* Roster Matrix */}
              <div className="lg:col-span-2">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                    Student Roster Matrix
                  </h2>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-[#8A92A6]" />
                      <input
                        type="text"
                        placeholder="Search student..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="bg-[#12151C] border-2 border-[#262B38] pl-7 pr-3 py-1 text-xs font-mono text-[#E8EAF0] focus:border-[#00F0FF] focus:outline-none h-8 w-48"
                      />
                    </div>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="bg-[#12151C] border-2 border-[#262B38] px-2 py-1 text-xs font-mono text-[#E8EAF0] focus:border-[#00F0FF] focus:outline-none h-8"
                    >
                      <option value="All">All Status</option>
                      <option value="On Track">On Track</option>
                      <option value="Stuck">Stuck</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>

                <div className="border-2 border-[#262B38] bg-[#12151C] overflow-hidden shadow-[4px_4px_0_0_#262B38]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b-2 border-[#262B38] bg-[#0B0D12]">
                          <th className="p-3 font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                            Student
                          </th>
                          <th className="p-3 font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                            Progress
                          </th>
                          <th className="p-3 font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                            Current Quest
                          </th>
                          <th className="p-3 font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                            Stats
                          </th>
                          <th className="p-3 font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#262B38]">
                        {filteredRoster.map((stu) => (
                          <tr
                            key={stu.id}
                            className="hover:bg-[#1A1E28] transition-colors"
                          >
                            <td className="p-3">
                              <p className="font-bold text-xs text-[#E8EAF0] uppercase">
                                {stu.name}
                              </p>
                              <p className="font-mono text-[9px] text-[#8A92A6]">
                                @{stu.handle}
                              </p>
                            </td>
                            <td className="p-3 font-mono text-xs text-[#00F0FF]">
                              {stu.completedCount} / {totalQuests}
                            </td>
                            <td className="p-3">
                              <p className="text-xs text-[#E8EAF0] truncate max-w-[150px]">
                                {stu.currentQuest}
                              </p>
                            </td>
                            <td className="p-3">
                              <div className="flex gap-3">
                                <span className="font-mono text-[10px] text-[#00FF66]">
                                  {stu.xp} XP
                                </span>
                                <span className="font-mono text-[10px] text-[#FF0055]">
                                  {stu.streak} 🔥
                                </span>
                              </div>
                              <p className="font-mono text-[9px] text-[#8A92A6] mt-1">
                                Active: {stu.lastActive}
                              </p>
                            </td>
                            <td className="p-3">
                              <Badge
                                variant={
                                  stu.status === "Completed"
                                    ? "cyan"
                                    : stu.status === "Stuck"
                                    ? "red"
                                    : "green"
                                }
                                size="sm"
                              >
                                {stu.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                        {filteredRoster.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="p-6 text-center text-xs font-mono text-[#8A92A6]"
                            >
                              No students enrolled in this class yet. Share join
                              code{" "}
                              <span className="text-[#00FF66] font-bold">
                                {activeClass?.join_code}
                              </span>{" "}
                              with your students.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
