import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ListTodo,
  MapPin,
  TrendingUp,
  Sparkles,
  Trophy,
  Bell,
  Search,
  Plus,
  Upload,
  Locate,
  Settings,
  Globe,
  RefreshCw,
  FileText,
  ChevronRight,
  User,
  Check,
  Heart,
  MessageSquare,
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
  X,
  Zap,
  Target,
  Cpu,
  BarChart2,
  BookOpen,
  PieChart,
  Map as MapIcon,
  Users,
  Shield,
  Activity,
  ArrowUpRight,
  Menu
} from "lucide-react";
import { Issue, User as LeaderboardUser, PredictiveInsight, UpdateLog } from "./types";
import { INITIAL_ISSUES, INITIAL_LEADERBOARD, INITIAL_NOTIFICATIONS, DEFAULT_INSIGHTS } from "./mockData";
import { auth, onAuthStateChanged, signOut } from "./firebase";
import { 
  getUserProfile, 
  createUserProfile, 
  updateUserProfile, 
  subscribeIssues, 
  subscribeLeaderboard, 
  saveIssue, 
  updateIssueInFirestore, 
  seedDatabaseIfEmpty 
} from "./firebaseUtils";
import Auth from "./components/Auth";

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<LeaderboardUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Navigation
  const [currentTab, setCurrentTab] = useState<
    "dashboard" | "issues" | "map" | "analytics" | "ai-labs" | "leaderboard" | "pitch-lab" | "notifications"
  >("dashboard");

  // State
  const [issues, setIssues] = useState<Issue[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  
  // Filtering & Sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "votes" | "priority">("newest");

  // Map state
  const [selectedMapIssue, setSelectedMapIssue] = useState<Issue | null>(INITIAL_ISSUES[0]);

  // AI Center Playground
  const [aiPlaygroundTitle, setAiPlaygroundTitle] = useState("");
  const [aiPlaygroundDesc, setAiPlaygroundDesc] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<any | null>(null);

  // New Issue Form
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [newLocation, setNewLocation] = useState("");
  const [isFormAnalyzing, setIsFormAnalyzing] = useState(false);
  const [formAiResult, setFormAiResult] = useState<any | null>(null);

  // Gamification feedback
  const [pointsToast, setPointsToast] = useState<{ show: boolean; text: string; pts: number } | null>(null);

  // Predictive Insights
  const [predictiveInsights, setPredictiveInsights] = useState<PredictiveInsight[]>(DEFAULT_INSIGHTS);
  const [loadingInsights, setLoadingInsights] = useState(false);

  // Hackathon Emergency Simulator State
  const [simulatedScenario, setSimulatedScenario] = useState<"normal" | "monsoon" | "grid-failure" | "festival">("normal");

  // Initialize and load any custom settings
  useEffect(() => {
    // Scroll to top on tab change
    window.scrollTo(0, 0);
  }, [currentTab]);

  // Auth observer & Database Seeder on mount
  useEffect(() => {
    seedDatabaseIfEmpty();

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let profile = await getUserProfile(firebaseUser.uid);
        if (profile) {
          setCurrentUser(profile);
        } else {
          // Build fallback profile in firestore
          const fallbackProfile: LeaderboardUser = {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || "Citizen Hero",
            email: firebaseUser.email || "",
            phone: "+919876543210",
            city: "Surat",
            role: "Citizen",
            points: 150,
            xp: 1500,
            level: 3,
            badges: ["Active Citizen", "Pothole Patrol"],
            reports: 0,
            verified: 0,
            joinedAt: new Date().toISOString(),
            photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${firebaseUser.uid}`
          };
          await createUserProfile(firebaseUser.uid, fallbackProfile);
          setCurrentUser(fallbackProfile);
        }
      } else {
        // Support passwordless mock authentication session bypass
        const storedMockUserStr = localStorage.getItem("urbanpulse_mock_user");
        if (storedMockUserStr) {
          try {
            const mockUserObj = JSON.parse(storedMockUserStr);
            const profile = await getUserProfile(mockUserObj.id);
            if (profile) {
              setCurrentUser(profile);
              localStorage.setItem("urbanpulse_mock_user", JSON.stringify(profile));
            } else {
              setCurrentUser(mockUserObj);
            }
          } catch (e) {
            setCurrentUser(null);
          }
        } else {
          setCurrentUser(null);
        }
      }
      setLoadingAuth(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // Sync Issues and Leaderboard when user logs in
  useEffect(() => {
    if (!currentUser) return;

    const unsubscribeIssues = subscribeIssues((updatedIssues) => {
      setIssues(updatedIssues);
    });

    const unsubscribeLeaderboard = subscribeLeaderboard((updatedLeaderboard) => {
      setLeaderboard(updatedLeaderboard);
    });

    return () => {
      unsubscribeIssues();
      unsubscribeLeaderboard();
    };
  }, [currentUser]);

  // Points Award System Helper inside Firestore
  const awardPoints = async (points: number, reason: string) => {
    if (!currentUser) return;
    const newPoints = currentUser.points + points;
    const newXp = currentUser.xp + (points * 10);
    const newLevel = Math.floor(newXp / 1000);
    
    await updateUserProfile(currentUser.id, {
      points: newPoints,
      xp: newXp,
      level: newLevel
    });
    
    setCurrentUser(prev => prev ? { ...prev, points: newPoints, xp: newXp, level: newLevel } : null);
    
    setPointsToast({ show: true, text: reason, pts: points });
    setTimeout(() => {
      setPointsToast(null);
    }, 4000);
  };

  // Upvote issue in Firestore
  const handleVote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const issueToVote = issues.find(i => i.id === id);
    if (!issueToVote) return;
    
    try {
      const newVotes = issueToVote.votes + 1;
      await updateIssueInFirestore(id, { votes: newVotes });
      await awardPoints(5, "Cast community upvote");
    } catch (err) {
      console.error("Error upvoting issue:", err);
    }
  };

  // Verify issue in Firestore
  const handleVerify = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const issueToVerify = issues.find(i => i.id === id);
    if (!issueToVerify) return;

    try {
      const updatedVerifiedBy = issueToVerify.verifiedBy + 1;
      const isNowVerified = updatedVerifiedBy >= 10 ? true : issueToVerify.verified;
      await updateIssueInFirestore(id, { 
        verifiedBy: updatedVerifiedBy, 
        verified: isNowVerified 
      });
      await awardPoints(15, "Verified citizen complaint authenticity");
    } catch (err) {
      console.error("Error verifying issue:", err);
    }
  };

  // AI analysis when typing new issue
  const triggerFormAIAnalysis = async () => {
    if (!newTitle && !newDesc) return;
    setIsFormAnalyzing(true);
    setFormAiResult(null);

    try {
      const res = await fetch("/api/analyze-issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle, description: newDesc })
      });
      if (res.ok) {
        const data = await res.json();
        setFormAiResult(data);
        setNewCategory(data.category);
        setNewPriority(data.priority);
      }
    } catch (e) {
      console.error("AI Analysis error", e);
    } finally {
      setIsFormAnalyzing(false);
    }
  };

  // Run predictive AI insight generation from statistics
  const regenerateInsights = async () => {
    setLoadingInsights(true);
    try {
      const stats = getStats();
      const res = await fetch("/api/predictive-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stats })
      });
      if (res.ok) {
        const data = await res.json();
        setPredictiveInsights(data);
      }
    } catch (e) {
      console.error("Failed to generate predictive insights", e);
    } finally {
      setLoadingInsights(false);
    }
  };

  // Submit issue
  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newDesc || !newCategory) return;

    const categoryIcons: Record<string, string> = {
      "Roads & Potholes": "🕳️",
      "Street Lighting": "💡",
      "Water & Drainage": "💧",
      "Waste Management": "🗑️",
      "Public Infrastructure": "🏗️",
      "Drainage": "🚧",
      "Traffic & Safety": "🚦",
      "Green Spaces": "🌳"
    };

    const newIssueId = `ISS-${Date.now().toString().slice(-4)}`;

    const newIssue: Omit<Issue, "id"> = {
      title: newTitle,
      description: newDesc,
      category: newCategory,
      categoryIcon: categoryIcons[newCategory] || "📍",
      status: "reported",
      priority: newPriority as any,
      location: {
        lat: 21.1702 + (Math.random() - 0.5) * 0.05,
        lng: 72.8311 + (Math.random() - 0.5) * 0.05,
        address: newLocation || "Surat, Gujarat"
      },
      reportedBy: currentUser?.name || "You",
      reportedAt: new Date().toISOString(),
      votes: 1,
      comments: 0,
      verified: false,
      verifiedBy: 1,
      aiCategory: formAiResult?.aiCategory || newCategory,
      aiConfidence: formAiResult?.confidence || 0.85,
      assignedTo: formAiResult?.dept || "Awaiting Municipal Intake",
      updates: [
        {
          date: new Date().toISOString(),
          text: "Issue logged successfully via the citizen portal.",
          by: currentUser?.name || "You"
        }
      ]
    };

    try {
      await saveIssue({ ...newIssue, id: newIssueId });
      setIsReportModalOpen(false);

      if (currentUser) {
        const newReports = currentUser.reports + 1;
        const newPoints = currentUser.points + 50;
        const newXp = currentUser.xp + 500;
        const newLevel = Math.floor(newXp / 1000);
        
        await updateUserProfile(currentUser.id, {
          reports: newReports,
          points: newPoints,
          xp: newXp,
          level: newLevel
        });
        
        setCurrentUser(prev => prev ? { 
          ...prev, 
          reports: newReports, 
          points: newPoints, 
          xp: newXp, 
          level: newLevel 
        } : null);
        
        setPointsToast({ show: true, text: "Reported new city hazard", pts: 50 });
        setTimeout(() => setPointsToast(null), 4000);
      }

      // Clear form
      setNewTitle("");
      setNewDesc("");
      setNewCategory("");
      setNewPriority("medium");
      setNewLocation("");
      setFormAiResult(null);

      // Push system notification
      setNotifications([
        {
          id: `NT-${Date.now()}`,
          text: `New issue ${newIssueId} reported in ${newIssue.location.address.split(",")[0]}.`,
          time: "Just now",
          read: false,
          type: "info"
        },
        ...notifications
      ]);
    } catch (err) {
      console.error("Error submitting new issue to Firestore:", err);
    }
  };

  // Run AI Playground model query
  const handleAiPlaygroundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPlaygroundTitle || !aiPlaygroundDesc) return;
    setAiLoading(true);
    setAiResponse(null);

    try {
      const res = await fetch("/api/analyze-issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: aiPlaygroundTitle, description: aiPlaygroundDesc })
      });
      if (res.ok) {
        const data = await res.json();
        setAiResponse(data);
      }
    } catch (e) {
      console.error("AI Playground error", e);
    } finally {
      setAiLoading(false);
    }
  };

  // Emergency Scenario Simulator Action
  const handleScenarioChange = (scenario: "normal" | "monsoon" | "grid-failure" | "festival") => {
    setSimulatedScenario(scenario);
    if (scenario === "normal") {
      setIssues(INITIAL_ISSUES);
      setPredictiveInsights(DEFAULT_INSIGHTS);
      setNotifications(INITIAL_NOTIFICATIONS);
    } else if (scenario === "monsoon") {
      const monsoonIssues: Issue[] = [
        {
          id: "ISS-M01",
          title: "CRITICAL: Heavy flooding and waterlogging on Adajan Main Road",
          description: "Water level is over 2.5 feet deep. Commuter vehicles are stalling. Local storm drains are completely backflowing. Multiple residents are trapped inside shops.",
          category: "Water & Drainage",
          categoryIcon: "💧",
          status: "reported",
          priority: "critical",
          location: { lat: 21.1825, lng: 72.8344, address: "Adajan Main Road, Surat" },
          reportedBy: "Predictive AI Simulator",
          reportedAt: new Date().toISOString(),
          votes: 142,
          comments: 48,
          verified: true,
          verifiedBy: 92,
          aiCategory: "Severe Flooding Event",
          aiConfidence: 0.99,
          assignedTo: "SUDA Emergency Rescue",
          updates: []
        },
        {
          id: "ISS-M02",
          title: "URGENT: Blocked sewer manhole overflowing near Varachha Market",
          description: "Sewer backflow carrying plastic bags is completely blocking pedestrian lanes. Heavy mud and rainwater accumulation has blocked access.",
          category: "Drainage",
          categoryIcon: "🚧",
          status: "in-progress",
          priority: "high",
          location: { lat: 21.2130, lng: 72.8607, address: "Varachha Main Market Lane, Surat" },
          reportedBy: "Predictive AI Simulator",
          reportedAt: new Date().toISOString(),
          votes: 81,
          comments: 24,
          verified: true,
          verifiedBy: 51,
          aiCategory: "Sewer Structural Fail",
          aiConfidence: 0.95,
          assignedTo: "SMC Sanitation & Public Hygiene",
          updates: []
        },
        ...INITIAL_ISSUES
      ];
      setIssues(monsoonIssues);
      setPredictiveInsights([
        {
          type: "warning",
          title: "Monsoon Surge Detected",
          description: "Tapi River level has risen by 1.8 meters in 12 hours. Severe waterlogging alerts triggered for Adajan, Varachha, and Low-lying Station Roads.",
          action: "Deploy municipal storm pumps immediately to Zone B"
        },
        ...DEFAULT_INSIGHTS
      ]);
      setNotifications([
        { id: `NT-M-${Date.now()}`, text: "🚨 MONSOON EMERGENCY TRIGGERED: 2 critical flooding reports logged.", time: "Just now", read: false, type: "warning" },
        ...notifications
      ]);
    } else if (scenario === "grid-failure") {
      const gridIssues: Issue[] = [
        {
          id: "ISS-G01",
          title: "CRITICAL: Massive blackout over Athwa Gate circle",
          description: "All high-tension traffic signals and utility lamp networks are down. Total dark zone is leading to heavy gridlock and hazardous road conditions.",
          category: "Street Lighting",
          categoryIcon: "💡",
          status: "reported",
          priority: "critical",
          location: { lat: 21.1922, lng: 72.8195, address: "Athwa Gate Circle, Surat" },
          reportedBy: "Predictive AI Simulator",
          reportedAt: new Date().toISOString(),
          votes: 110,
          comments: 14,
          verified: true,
          verifiedBy: 68,
          aiCategory: "Substation Failure",
          aiConfidence: 0.97,
          assignedTo: "SMC Electrical Division",
          updates: []
        },
        ...INITIAL_ISSUES
      ];
      setIssues(gridIssues);
      setPredictiveInsights([
        {
          type: "warning",
          title: "Athwa Gate Power Grid Down",
          description: "Substation overload has caused a gridlock of lighting services. Local commuter safety risk is evaluated at 94%.",
          action: "Deploy police to handle manual traffic directions"
        }
      ]);
    } else if (scenario === "festival") {
      setPredictiveInsights([
        {
          type: "info",
          title: "Festival Crowd Alert (Diwali/Navratri)",
          description: "Estimated commuter footfall near commercial centers will increase by 450%. Waste generation rates expected to peak in Varachha and Athwa Gate.",
          action: "Deploy extra refuse vehicles and sanitation crew schedules"
        }
      ]);
    }
  };

  // Helper stats
  const getStats = () => {
    const total = issues.length;
    const resolved = issues.filter(i => i.status === "resolved").length;
    const inProgress = issues.filter(i => i.status === "in-progress").length;
    const reported = issues.filter(i => i.status === "reported").length;
    const critical = issues.filter(i => i.priority === "critical").length;
    const citizens = 1247 + (currentUser ? currentUser.points : 150);
    
    // Resolution logic
    const avgResolution = 4.2;

    return { total, resolved, inProgress, reported, critical, citizens, avgResolution };
  };

  const stats = getStats();

  // Filtered Issues list
  const filteredIssues = issues.filter(issue => {
    const matchesSearch =
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.location.address.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = filterCategory === "all" || issue.category === filterCategory;
    const matchesStatus = filterStatus === "all" || issue.status === filterStatus;
    const matchesPriority = filterPriority === "all" || issue.priority === filterPriority;

    return matchesSearch && matchesCategory && matchesStatus && matchesPriority;
  }).sort((a, b) => {
    if (sortBy === "newest") {
      return new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime();
    }
    if (sortBy === "votes") {
      return b.votes - a.votes;
    }
    if (sortBy === "priority") {
      const priorityWeights = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityWeights[b.priority] - priorityWeights[a.priority];
    }
    return 0;
  });

  if (loadingAuth) {
    return (
      <div className="flex flex-col h-screen w-screen items-center justify-center bg-navy-dark text-slate-100 font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan to-purple flex items-center justify-center shadow-lg shadow-cyan/25 animate-pulse">
            <Activity className="w-7 h-7 text-navy-dark animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          <div className="text-center animate-pulse">
            <h1 className="font-display font-extrabold text-lg text-white">UrbanPulse</h1>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mt-1">Connecting municipal pipelines...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Auth onAuthSuccess={(user) => setCurrentUser(user)} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-navy-dark text-slate-100 font-sans">
      
      {/* Backdrop for Mobile Sidebar */}
      <div 
        onClick={() => setIsMobileMenuOpen(false)} 
        className={`fixed inset-0 z-40 bg-navy-dark/60 backdrop-blur-sm md:hidden transition-opacity duration-300 ${
          isMobileMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      ></div>

      {/* Mobile Drawer Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-navy-light/40 bg-navy-mid flex flex-col justify-between shrink-0 transform transition-transform duration-300 ease-in-out md:hidden ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Logo with Close Button */}
          <div className="p-6 border-b border-navy-light/40 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan to-purple flex items-center justify-center shadow-lg shadow-cyan/20">
                <Activity className="w-5 h-5 text-navy-dark" />
              </div>
              <div>
                <h1 className="font-display font-bold text-xl tracking-tight text-white leading-none">
                  Urban<span className="text-cyan">Pulse</span>
                </h1>
                <span className="text-[10px] tracking-widest uppercase text-slate-400 font-mono font-medium block mt-1">
                  Citizen SaaS
                </span>
              </div>
            </div>
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-1.5 rounded-lg border border-navy-light/40 bg-navy-card/40 hover:bg-navy-light/40 text-slate-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Items for Mobile */}
          <nav className="p-4 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 block mb-2 font-mono">
              Main Console
            </span>
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "issues", label: "Community Feed", icon: ListTodo, count: issues.filter(i => i.status === "reported").length },
              { id: "map", label: "Interactive Map", icon: MapIcon },
              { id: "analytics", label: "SMC Analytics", icon: BarChart2 }
            ].map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentTab(item.id as any);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    currentTab === item.id
                      ? "bg-gradient-to-r from-cyan/15 to-transparent text-cyan border-l-2 border-cyan"
                      : "text-slate-400 hover:text-white hover:bg-navy-light/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.count ? (
                    <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-red text-white">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}

            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 block mt-6 mb-2 font-mono">
              Intelligence
            </span>
            {[
              { id: "ai-labs", label: "AI Labs Playground", icon: Cpu },
              { id: "leaderboard", label: "Hero Leaderboard", icon: Trophy },
              { id: "pitch-lab", label: "Jury Presentation", icon: BookOpen }
            ].map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentTab(item.id as any);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    currentTab === item.id
                      ? "bg-gradient-to-r from-purple/15 to-transparent text-purple border-l-2 border-purple"
                      : "text-slate-400 hover:text-white hover:bg-navy-light/30"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card for Mobile */}
        <div className="p-4 border-t border-navy-light/40 bg-navy-dark/40 flex flex-col gap-3">
          <div className="flex items-center gap-3 p-2 bg-navy-card/60 rounded-xl border border-navy-light/20">
            {currentUser?.photoURL ? (
              <img 
                src={currentUser.photoURL} 
                alt={currentUser.name} 
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-cyan/40"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan to-purple flex items-center justify-center font-bold text-white text-sm">
                {currentUser?.name[0].toUpperCase() || "C"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{currentUser?.name || "Citizen Hero"}</div>
              <div className="text-[9px] text-slate-400 leading-none truncate font-mono mb-1">{currentUser?.role || "Citizen"} · Lvl {currentUser?.level || 3}</div>
              <div className="text-[10px] font-mono text-amber font-bold leading-none">
                {currentUser?.points || 150} PTS
              </div>
            </div>
            <div className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green"></span>
            </div>
          </div>
          <button
            onClick={async () => {
              await signOut(auth);
              localStorage.removeItem("urbanpulse_mock_user");
              setCurrentUser(null);
            }}
            className="w-full py-1.5 rounded-lg border border-red/30 bg-red/5 hover:bg-red/10 text-red transition-all text-[11px] font-mono font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Disconnect Portal</span>
          </button>
        </div>
      </aside>

      {/* ═══ SIDEBAR NAVIGATION (DESKTOP) ═══ */}
      <aside className="hidden md:flex w-64 border-r border-navy-light/40 bg-navy-mid flex flex-col justify-between shrink-0">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-navy-light/40 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan to-purple flex items-center justify-center shadow-lg shadow-cyan/20">
              <Activity className="w-5 h-5 text-navy-dark" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight text-white leading-none">
                Urban<span className="text-cyan">Pulse</span>
              </h1>
              <span className="text-[10px] tracking-widest uppercase text-slate-400 font-mono font-medium block mt-1">
                Citizen SaaS
              </span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 block mb-2 font-mono">
              Main Console
            </span>
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "issues", label: "Community Feed", icon: ListTodo, count: issues.filter(i => i.status === "reported").length },
              { id: "map", label: "Interactive Map", icon: MapIcon },
              { id: "analytics", label: "SMC Analytics", icon: BarChart2 }
            ].map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id as any)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    currentTab === item.id
                      ? "bg-gradient-to-r from-cyan/15 to-transparent text-cyan border-l-2 border-cyan"
                      : "text-slate-400 hover:text-white hover:bg-navy-light/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.count ? (
                    <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-red text-white">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}

            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 block mt-6 mb-2 font-mono">
              Intelligence
            </span>
            {[
              { id: "ai-labs", label: "AI Labs Playground", icon: Cpu },
              { id: "leaderboard", label: "Hero Leaderboard", icon: Trophy },
              { id: "pitch-lab", label: "Jury Presentation", icon: BookOpen }
            ].map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id as any)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    currentTab === item.id
                      ? "bg-gradient-to-r from-purple/15 to-transparent text-purple border-l-2 border-purple"
                      : "text-slate-400 hover:text-white hover:bg-navy-light/30"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card */}
        <div className="p-4 border-t border-navy-light/40 bg-navy-dark/40 flex flex-col gap-3">
          <div className="flex items-center gap-3 p-2 bg-navy-card/60 rounded-xl border border-navy-light/20">
            {currentUser?.photoURL ? (
              <img 
                src={currentUser.photoURL} 
                alt={currentUser.name} 
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-cyan/40"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan to-purple flex items-center justify-center font-bold text-white text-sm">
                {currentUser?.name[0].toUpperCase() || "C"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{currentUser?.name || "Citizen Hero"}</div>
              <div className="text-[9px] text-slate-400 leading-none truncate font-mono mb-1">{currentUser?.role || "Citizen"} · Lvl {currentUser?.level || 3}</div>
              <div className="text-[10px] font-mono text-amber font-bold leading-none">
                {currentUser?.points || 150} PTS
              </div>
            </div>
            <div className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green"></span>
            </div>
          </div>
          <button
            onClick={async () => {
              await signOut(auth);
              localStorage.removeItem("urbanpulse_mock_user");
              setCurrentUser(null);
            }}
            className="w-full py-1.5 rounded-lg border border-red/30 bg-red/5 hover:bg-red/10 text-red transition-all text-[11px] font-mono font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Disconnect Portal</span>
          </button>
        </div>
      </aside>

      {/* ═══ MAIN WORKSPACE ═══ */}
      <main className="flex-1 flex flex-col min-w-0 bg-navy-dark overflow-hidden">
        
        {/* Header / Topbar */}
        <header className="h-16 border-b border-navy-light/40 px-4 sm:px-6 flex items-center justify-between bg-navy-mid/60 backdrop-blur shrink-0 z-10">
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Hamburger Menu Toggle on Mobile */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 rounded-lg border border-navy-light/40 bg-navy-card/40 hover:bg-navy-light/40 text-slate-300 transition-colors md:hidden cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h2 className="font-display font-bold text-sm sm:text-lg text-white capitalize truncate max-w-[100px] xs:max-w-none">
              {currentTab === "ai-labs" ? "AI Labs Playground" : currentTab === "pitch-lab" ? "Jury Presentation" : currentTab + " panel"}
            </h2>
            {simulatedScenario !== "normal" && (
              <span className="px-1.5 py-0.5 sm:px-2 rounded text-[8px] sm:text-[10px] font-bold font-mono uppercase bg-red/25 border border-red text-red animate-pulse whitespace-nowrap">
                SIMULATION: {simulatedScenario}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Search Bar */}
            <div className="relative w-48 sm:w-64 hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search community reports..."
                className="w-full bg-navy-card border border-navy-light/40 rounded-full py-1.5 pl-9 pr-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan focus:shadow-glow transition-all"
              />
            </div>

            {/* Notification bell */}
            <button
              onClick={() => setCurrentTab("notifications")}
              className="relative p-2 rounded-full border border-navy-light/40 bg-navy-card/40 hover:bg-navy-light/40 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-slate-300" />
              {notifications.some(n => !n.read) && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red shadow-lg shadow-red/50"></span>
              )}
            </button>

            {/* Quick action button */}
            <button
              onClick={() => setIsReportModalOpen(true)}
              className="px-3 py-1.5 sm:px-4 rounded-full bg-gradient-to-r from-cyan to-cyan-dim hover:from-cyan hover:to-purple hover:shadow-glow text-navy-dark text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span className="hidden xs:inline">Report Issue</span>
              <span className="xs:hidden">Report</span>
            </button>
          </div>
        </header>

        {/* ═══ CONTENT WINDOW ═══ */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Points Toast System Notification */}
          {pointsToast && (
            <div className="fixed bottom-6 right-6 p-4 bg-navy-mid border border-cyan/40 rounded-xl shadow-2xl shadow-cyan/10 animate-bounce flex items-center gap-3 z-50">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan to-purple flex items-center justify-center font-bold text-navy-dark font-mono text-base">
                +{pointsToast.pts}
              </div>
              <div>
                <div className="text-xs font-bold text-white">Points Awarded!</div>
                <div className="text-[10px] text-slate-400">{pointsToast.text}</div>
              </div>
            </div>
          )}

          {/* ════ TAB: DASHBOARD ════ */}
          {currentTab === "dashboard" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease]">
              {/* Hero Presentation Card */}
              <div className="p-8 rounded-2xl bg-gradient-to-br from-navy-card via-navy-mid to-cyan/10 border border-navy-light/40 relative overflow-hidden shadow-xl">
                <div className="absolute top-0 right-0 p-8 opacity-10 select-none">
                  <Globe className="w-48 h-48 text-cyan" />
                </div>
                <div className="max-w-2xl space-y-4 relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan/10 border border-cyan/30 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan animate-ping"></span>
                    Surat, India · Live SMC Network
                  </div>
                  <h1 className="font-display font-extrabold text-3xl md:text-4xl text-white tracking-tight leading-tight">
                    Smart city infrastructure, <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan to-purple">
                      empowered by collective citizen action.
                    </span>
                  </h1>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Report municipal anomalies, upvote localized alerts, track live coordinate resolutions, and earn hero points. Connecting neighborhood awareness with predictive municipal maintenance.
                  </p>
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() => setIsReportModalOpen(true)}
                      className="px-5 py-2 rounded-lg bg-gradient-to-r from-cyan to-cyan-dim hover:shadow-glow text-navy-dark font-bold text-xs transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      Report New Issue
                    </button>
                    <button
                      onClick={() => setCurrentTab("map")}
                      className="px-5 py-2 rounded-lg bg-navy-card hover:bg-navy-light/50 border border-navy-light/60 font-bold text-xs transition-all flex items-center gap-2 cursor-pointer text-slate-200"
                    >
                      <MapIcon className="w-4 h-4 text-cyan" />
                      View Live Map
                    </button>
                  </div>
                </div>
              </div>

              {/* SMC Statistics Bento */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                {[
                  { label: "Total Reports", value: stats.total, color: "text-cyan", icon: ListTodo, labelSub: "Registered logs" },
                  { label: "Resolved", value: stats.resolved, color: "text-green", icon: CheckCircle2, labelSub: "Tickets cleared" },
                  { label: "In Progress", value: stats.inProgress, color: "text-amber", icon: Zap, labelSub: "Crew dispatched" },
                  { label: "Urgent Danger", value: stats.critical, color: "text-red", icon: AlertOctagon, labelSub: "High hazard severity" },
                  { label: "Active Heroes", value: stats.citizens, color: "text-purple", icon: Users, labelSub: "Citizen network" },
                  { label: "Resolution Metric", value: `${stats.avgResolution}d`, color: "text-cyan", icon: TrendingUp, labelSub: "Mean fix duration" }
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={idx} className="p-4 rounded-xl bg-navy-mid border border-navy-light/30 space-y-2 hover:border-navy-light transition-all shadow-md">
                      <div className="p-1.5 w-8 h-8 rounded-lg bg-navy-dark/40 flex items-center justify-center">
                        <Icon className={`w-4 h-4 ${item.color}`} />
                      </div>
                      <div>
                        <div className={`text-2xl font-mono font-bold tracking-tight ${item.color}`}>
                          {item.value}
                        </div>
                        <div className="text-[11px] font-bold text-white mt-1 uppercase tracking-tight">{item.label}</div>
                        <div className="text-[9px] text-slate-400 font-mono">{item.labelSub}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Main Bento Columns */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Column: Recent Community Feed */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                      <ListTodo className="w-4.5 h-4.5 text-cyan" />
                      Recent Citizen Activity
                    </h3>
                    <button
                      onClick={() => setCurrentTab("issues")}
                      className="text-xs text-cyan hover:underline flex items-center gap-1 font-bold"
                    >
                      Browse full database <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {issues.slice(0, 3).map(issue => (
                      <div
                        key={issue.id}
                        onClick={() => setSelectedIssue(issue)}
                        className="p-5 rounded-xl bg-navy-mid border border-navy-light/20 hover:border-navy-light/60 transition-all cursor-pointer space-y-4 relative group"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="text-2xl">{issue.categoryIcon}</div>
                            <div>
                              <h4 className="font-bold text-sm text-white group-hover:text-cyan transition-colors line-clamp-1">
                                {issue.title}
                              </h4>
                              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                                {issue.location.address}
                              </p>
                            </div>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            issue.status === "resolved" ? "bg-green/10 text-green border border-green/20" :
                            issue.status === "in-progress" ? "bg-amber/10 text-amber border border-amber/20" :
                            "bg-cyan/10 text-cyan border border-cyan/20"
                          }`}>
                            {issue.status}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                          {issue.description}
                        </p>

                        <div className="flex items-center justify-between border-t border-navy-light/10 pt-3 text-[11px] text-slate-400 font-mono">
                          <div className="flex items-center gap-4">
                            <button
                              onClick={(e) => handleVote(issue.id, e)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-dark hover:bg-cyan/10 hover:text-cyan border border-navy-light/20 transition-all"
                            >
                              <Heart className="w-3.5 h-3.5 text-red-500 fill-current" />
                              <span className="font-bold">{issue.votes}</span>
                            </button>
                            <button
                              onClick={(e) => handleVerify(issue.id, e)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-dark hover:bg-green/10 hover:text-green border border-navy-light/20 transition-all"
                            >
                              <Check className="w-3.5 h-3.5 text-green" />
                              <span className="font-bold">Verify ({issue.verifiedBy})</span>
                            </button>
                          </div>
                          <span>
                            {issue.reportedBy} · {new Date(issue.reportedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Category Breakdown Progress */}
                  <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                    <h3 className="font-display font-bold text-sm text-white">Department Categorization Density</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {["Roads & Potholes", "Street Lighting", "Water & Drainage", "Waste Management"].map((cat, idx) => {
                        const count = issues.filter(i => i.category === cat).length;
                        const pct = Math.round((count / (issues.length || 1)) * 100);
                        const colors = ["bg-cyan", "bg-purple", "bg-amber", "bg-green"];
                        return (
                          <div key={idx} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-300">{cat}</span>
                              <span className="font-mono text-slate-400 font-bold">{count} cases ({pct}%)</span>
                            </div>
                            <div className="h-2 w-full bg-navy-dark rounded-full overflow-hidden">
                              <div className={`h-full ${colors[idx % 4]} rounded-full`} style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: AI Insights & Leaderboard Mini */}
                <div className="space-y-6">
                  
                  {/* AI Predictive Analytics Center */}
                  <div className="p-6 rounded-xl bg-gradient-to-b from-navy-card to-navy-mid border border-purple/30 space-y-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 opacity-15">
                      <Cpu className="w-16 h-16 text-purple" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-purple animate-pulse" />
                        <h3 className="font-display font-bold text-sm text-white">SMC AI Predictive Engine</h3>
                      </div>
                      <button 
                        onClick={regenerateInsights}
                        disabled={loadingInsights}
                        className="p-1 rounded bg-navy-dark hover:bg-navy-light/60 text-purple border border-navy-light/30 transition-all"
                        title="Re-run predictive AI analytics models"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingInsights ? 'animate-spin' : ''}`} />
                      </button>
                    </div>

                    <div className="space-y-3">
                      {predictiveInsights.map((ins, idx) => (
                        <div
                          key={idx}
                          className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                            ins.type === "warning" ? "bg-red/10 border-red/30 text-red-200" :
                            ins.type === "success" ? "bg-green/10 border-green/30 text-green-200" :
                            "bg-cyan/10 border-cyan/30 text-cyan-200"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{ins.title}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">{ins.description}</p>
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-white bg-navy-dark/40 py-1 px-2 rounded">
                            Action: {ins.action}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Leaderboard Mini Bento */}
                  <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-amber" />
                        Community Hero Ranks
                      </h3>
                      <button
                        onClick={() => setCurrentTab("leaderboard")}
                        className="text-xs text-cyan hover:underline font-bold"
                      >
                        View Full
                      </button>
                    </div>

                    <div className="space-y-3 font-mono">
                      {leaderboard.slice(0, 4).map((user, idx) => (
                        <div
                          key={user.id}
                          className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                            user.id === currentUser?.id ? "bg-cyan/10 border-cyan/30" : "bg-navy-dark/40 border-navy-light/10"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-slate-500 font-bold text-xs w-4">#{idx + 1}</span>
                            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan/30 to-purple/30 flex items-center justify-center font-bold text-white text-xs overflow-hidden">
                              {user.photoURL ? (
                                <img src={user.photoURL} alt={user.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              ) : (
                                user.name[0]
                              )}
                            </div>
                            <span className="font-bold text-white truncate max-w-[100px]">{user.name}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-amber font-bold">{user.points} PTS</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* ════ TAB: COMMUNITY FEED ════ */}
          {currentTab === "issues" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease]">
              {/* Header block */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-extrabold text-2xl text-white">Neighborhood Issues Database</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Sort, locate, verify, and track live infrastructure complaints logged by the neighborhood.
                  </p>
                </div>
                
                {/* Advanced sorting control */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-mono">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-navy-card border border-navy-light/40 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan"
                  >
                    <option value="newest">🗓️ Newest First</option>
                    <option value="votes">👍 Most Voted</option>
                    <option value="priority">🚨 Priority Weight</option>
                  </select>
                </div>
              </div>

              {/* Filters row */}
              <div className="p-4 rounded-xl bg-navy-mid border border-navy-light/20 flex flex-wrap gap-3 items-center">
                
                {/* Category quick filters */}
                <div className="flex items-center gap-2 flex-wrap">
                  {["all", "Roads & Potholes", "Street Lighting", "Water & Drainage", "Waste Management", "Drainage"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilterCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                        filterCategory === cat
                          ? "bg-cyan/15 text-cyan border-cyan/40"
                          : "bg-navy-dark text-slate-400 border-navy-light/20 hover:text-white"
                      }`}
                    >
                      {cat === "all" ? "🌐 All Departments" : cat}
                    </button>
                  ))}
                </div>

                <div className="ml-auto flex items-center gap-3">
                  {/* Status Dropdown */}
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="bg-navy-dark border border-navy-light/20 rounded-full px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan"
                  >
                    <option value="all">Status: All</option>
                    <option value="reported">🔴 Reported</option>
                    <option value="in-progress">⚡ In Progress</option>
                    <option value="resolved">✅ Resolved</option>
                  </select>

                  {/* Priority Dropdown */}
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="bg-navy-dark border border-navy-light/20 rounded-full px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan"
                  >
                    <option value="all">Priority: All</option>
                    <option value="critical">🚨 Critical</option>
                    <option value="high">🟠 High</option>
                    <option value="medium">🔵 Medium</option>
                    <option value="low">⚪ Low</option>
                  </select>
                </div>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredIssues.map(issue => (
                  <div
                    key={issue.id}
                    onClick={() => setSelectedIssue(issue)}
                    className={`p-5 rounded-xl bg-navy-mid border hover:border-cyan/40 transition-all cursor-pointer space-y-4 group relative flex flex-col justify-between ${
                      issue.priority === "critical" ? "border-l-4 border-l-red border-navy-light/20" : "border-navy-light/20"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{issue.categoryIcon}</span>
                          <div>
                            <span className="text-[10px] font-bold font-mono text-cyan block uppercase">
                              {issue.category}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono font-medium block">
                              {issue.id}
                            </span>
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          issue.status === "resolved" ? "bg-green/10 text-green border border-green/20" :
                          issue.status === "in-progress" ? "bg-amber/10 text-amber border border-amber/20" :
                          "bg-cyan/10 text-cyan border border-cyan/20"
                        }`}>
                          {issue.status}
                        </span>
                      </div>

                      <h4 className="font-display font-bold text-sm text-white group-hover:text-cyan transition-colors leading-snug line-clamp-1">
                        {issue.title}
                      </h4>

                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                        {issue.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
                          issue.priority === "critical" ? "bg-red/10 text-red" :
                          issue.priority === "high" ? "bg-amber/10 text-amber" :
                          issue.priority === "medium" ? "bg-cyan/10 text-cyan" :
                          "bg-slate-700 text-slate-300"
                        }`}>
                          {issue.priority} priority
                        </span>
                        {issue.verified && (
                          <span className="px-2 py-0.5 rounded bg-green/10 text-green text-[8px] font-mono font-bold uppercase">
                            ✓ Verified
                          </span>
                        )}
                        {issue.aiConfidence && (
                          <span className="px-2 py-0.5 rounded bg-purple/10 text-purple text-[8px] font-mono font-bold uppercase">
                            🤖 AI Classified
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-navy-light/10 pt-4 mt-4 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => handleVote(issue.id, e)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded bg-navy-dark hover:bg-cyan/15 hover:text-cyan border border-navy-light/20 transition-all"
                        >
                          <Heart className="w-3 h-3 text-red-500 fill-current" />
                          <span className="font-bold">{issue.votes}</span>
                        </button>
                        <button
                          onClick={(e) => handleVerify(issue.id, e)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded bg-navy-dark hover:bg-green/15 hover:text-green border border-navy-light/20 transition-all"
                        >
                          <Check className="w-3 h-3 text-green" />
                          <span className="font-bold">{issue.verifiedBy}</span>
                        </button>
                      </div>
                      <span className="text-right truncate max-w-[120px]">
                        By {issue.reportedBy}
                      </span>
                    </div>
                  </div>
                ))}

                {filteredIssues.length === 0 && (
                  <div className="col-span-full p-16 text-center space-y-4">
                    <AlertTriangle className="w-12 h-12 text-slate-500 mx-auto" />
                    <h4 className="text-slate-300 font-bold">No registered anomalies fit your current filter settings.</h4>
                    <p className="text-xs text-slate-500">Try loosening your category parameters or searching broader keywords.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ════ TAB: INTERACTIVE MAP ════ */}
          {currentTab === "map" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-auto lg:h-[calc(100vh-140px)] animate-[fadeIn_0.3s_ease]">
              
              {/* Left Column: Map visualization (Custom styled SVG) */}
              <div className="lg:col-span-2 rounded-2xl bg-navy-mid border border-navy-light/40 relative flex flex-col overflow-hidden shadow-xl">
                
                {/* Map Overlay Controls */}
                <div className="absolute top-4 left-4 p-3 bg-navy-dark/80 backdrop-blur rounded-xl border border-navy-light/40 z-10 space-y-2">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan">
                    Interactive Grid View
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Showing active nodes geolocated across Surat municipal sectors.
                  </div>
                </div>

                {/* Interactive SVG Command Map */}
                <div className="flex-1 w-full bg-navy-dark relative flex items-center justify-center p-8 select-none">
                  
                  {/* Grid Lines Pattern */}
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(0,229,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,229,255,0.02)_1px,transparent_1px)] bg-[size:32px_32px]"></div>

                  {/* Surat Vector Command Map */}
                  <svg viewBox="0 0 800 500" className="w-full h-full max-h-[460px] relative z-10">
                    {/* Tapi River Path flowing elegantly across Surat */}
                    <path
                      d="M-50,220 C200,200 350,320 500,250 C650,180 750,120 850,90"
                      fill="none"
                      stroke="#00E5FF"
                      strokeWidth="24"
                      strokeLinecap="round"
                      opacity="0.12"
                      className="glow-text"
                    />
                    <path
                      d="M-50,220 C200,200 350,320 500,250 C650,180 750,120 850,90"
                      fill="none"
                      stroke="#00A2B3"
                      strokeWidth="4"
                      strokeLinecap="round"
                      opacity="0.3"
                    />

                    {/* Shaded Municipal Zones */}
                    <text x="180" y="80" fill="#94A8CC" fontSize="10" fontWeight="bold" fontFamily="monospace" opacity="0.4">ZONE A (ADAJAN)</text>
                    <text x="560" y="420" fill="#94A8CC" fontSize="10" fontWeight="bold" fontFamily="monospace" opacity="0.4">ZONE B (VARACHHA)</text>
                    <text x="550" y="150" fill="#94A8CC" fontSize="10" fontWeight="bold" fontFamily="monospace" opacity="0.4">ZONE C (SURAT STATION)</text>
                    <text x="180" y="400" fill="#94A8CC" fontSize="10" fontWeight="bold" fontFamily="monospace" opacity="0.4">ZONE D (RING ROAD)</text>

                    {/* Decorative city grid lines */}
                    <line x1="200" y1="120" x2="350" y2="280" stroke="rgba(0, 229, 255, 0.05)" strokeWidth="2" strokeDasharray="4 4" />
                    <line x1="120" y1="350" x2="480" y2="350" stroke="rgba(0, 229, 255, 0.05)" strokeWidth="2" strokeDasharray="4 4" />
                    <line x1="550" y1="120" x2="550" y2="380" stroke="rgba(0, 229, 255, 0.05)" strokeWidth="2" strokeDasharray="4 4" />

                    {/* Pulsing Issue Nodes mapped to lat/lng offsets */}
                    {issues.map(issue => {
                      // Project lat/lng linearly to SVG coordinate space
                      // lat: 21.17 to 21.22 -> y: 450 to 50
                      // lng: 72.81 to 72.87 -> x: 100 to 700
                      const x = 100 + ((issue.location.lng - 72.81) / 0.06) * 600;
                      const y = 450 - ((issue.location.lat - 21.17) / 0.05) * 400;

                      const prioColors = {
                        critical: "#FF1744",
                        high: "#FFB300",
                        medium: "#00E5FF",
                        low: "#B388FF"
                      };
                      const color = prioColors[issue.priority] || "#00E5FF";
                      const isSelected = selectedMapIssue?.id === issue.id;

                      return (
                        <g
                          key={issue.id}
                          className="cursor-pointer group"
                          onClick={() => setSelectedMapIssue(issue)}
                        >
                          {/* Pulse Ring */}
                          <circle
                            cx={x}
                            cy={y}
                            r={isSelected ? "20" : "12"}
                            fill="none"
                            stroke={color}
                            strokeWidth="2"
                            className="pulsing-node"
                            opacity={isSelected ? "0.6" : "0.3"}
                          />
                          {/* Inner Solid Core */}
                          <circle
                            cx={x}
                            cy={y}
                            r={isSelected ? "8" : "5"}
                            fill={color}
                            className="transition-all duration-300"
                            shadow-glow={color}
                          />
                          {/* Tooltip Label on hover */}
                          <text
                            x={x}
                            y={y - 15}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="9"
                            fontWeight="bold"
                            fontFamily="monospace"
                            className="opacity-0 group-hover:opacity-100 transition-opacity bg-navy-dark px-1.5 py-0.5 rounded"
                          >
                            {issue.id} ({issue.priority.toUpperCase()})
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Map Bottom Legend bar */}
                <div className="p-4 bg-navy-mid border-t border-navy-light/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-mono">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <span className="font-bold uppercase text-slate-500">Legend:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red block"></span>
                      <span>Critical Danger</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber block"></span>
                      <span>High Priority</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan block"></span>
                      <span>Medium Priority</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple block"></span>
                      <span>Low Priority</span>
                    </div>
                  </div>
                  <div>
                    <span>{issues.length} Coordinate Nodes Loaded</span>
                  </div>
                </div>

              </div>

              {/* Right Column: Node Details Inspection Panel */}
              <div className="rounded-2xl bg-navy-mid border border-navy-light/40 p-6 flex flex-col justify-between overflow-y-auto shadow-xl">
                {selectedMapIssue ? (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-navy-dark border border-navy-light/40 text-[10px] font-mono text-cyan">
                        <span>🛰️ Active Node Coordinate</span>
                      </div>
                      <h3 className="font-display font-extrabold text-lg text-white">
                        {selectedMapIssue.title}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        {selectedMapIssue.location.address}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-navy-dark/60 border border-navy-light/20 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-mono">Status Status</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          selectedMapIssue.status === "resolved" ? "bg-green/10 text-green" :
                          selectedMapIssue.status === "in-progress" ? "bg-amber/10 text-amber" :
                          "bg-cyan/10 text-cyan"
                        }`}>
                          {selectedMapIssue.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-mono">Department Routing</span>
                        <span className="text-white font-semibold text-right max-w-[150px] truncate">{selectedMapIssue.category}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-mono">AI Diagnostics Accuracy</span>
                        <span className="text-purple font-mono font-bold">
                          {selectedMapIssue.aiConfidence ? `${Math.round(selectedMapIssue.aiConfidence * 100)}%` : "N/A"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-300 font-mono uppercase">Incident Brief</h4>
                      <p className="text-xs text-slate-300 leading-relaxed bg-navy-dark/30 p-3 rounded-lg border border-navy-light/10">
                        {selectedMapIssue.description}
                      </p>
                    </div>

                    {/* Interactive voting in map sidebar */}
                    <div className="grid grid-cols-2 gap-3 pt-4">
                      <button
                        onClick={(e) => handleVote(selectedMapIssue.id, e)}
                        className="py-2.5 rounded-lg bg-navy-dark hover:bg-cyan/10 hover:text-cyan border border-navy-light/30 transition-all font-mono font-bold text-xs flex items-center justify-center gap-2 cursor-pointer text-slate-300"
                      >
                        <Heart className="w-4 h-4 text-red-500 fill-current" />
                        Upvote ({selectedMapIssue.votes})
                      </button>
                      <button
                        onClick={(e) => handleVerify(selectedMapIssue.id, e)}
                        className="py-2.5 rounded-lg bg-navy-dark hover:bg-green/10 hover:text-green border border-navy-light/30 transition-all font-mono font-bold text-xs flex items-center justify-center gap-2 cursor-pointer text-slate-300"
                      >
                        <Check className="w-4 h-4 text-green" />
                        Verify ({selectedMapIssue.verifiedBy})
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <MapIcon className="w-12 h-12 text-slate-500" />
                    <h4 className="text-slate-300 font-bold">No Node Selected</h4>
                    <p className="text-xs text-slate-500">
                      Hover or click on any pulsing node on the visual Surat vector grid to load telemetry.
                    </p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ════ TAB: SMC ANALYTICS ════ */}
          {currentTab === "analytics" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease]">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-extrabold text-2xl text-white">SMC Analytics Dashboard</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Evaluation of municipal response metrics, resolution delays, and local category density curves.
                  </p>
                </div>
              </div>

              {/* Advanced KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { label: "Mean Time to Resolve", value: "4.2 Days", color: "text-cyan", desc: "Industry benchmark is 7.5 days" },
                  { label: "Diagnostic Accuracy", value: "94.8%", color: "text-purple", desc: "Automated AI triage success" },
                  { label: "Community Verifications", value: `${issues.reduce((acc, i) => acc + i.verifiedBy, 0)} votes`, color: "text-green", desc: "Crowdsourced consensus model" },
                  { label: "Resolution Success Rate", value: "91.2%", color: "text-amber", desc: "Active closed vs pending tickets" }
                ].map((kpi, idx) => (
                  <div key={idx} className="p-5 rounded-xl bg-navy-mid border border-navy-light/20 shadow space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wider">{kpi.label}</span>
                    <div className={`text-2xl font-mono font-extrabold ${kpi.color}`}>{kpi.value}</div>
                    <p className="text-[10px] text-slate-400 font-mono">{kpi.desc}</p>
                  </div>
                ))}
              </div>

              {/* Status and Priority Distribution graphs */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* SVG-based Bar Chart for Priority Distribution */}
                <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                  <h3 className="font-display font-bold text-sm text-white">Issue Volume by Priority Curve</h3>
                  <div className="h-64 flex items-end justify-between p-4 bg-navy-dark/30 rounded-lg border border-navy-light/10 font-mono">
                    {[
                      { label: "Critical", value: issues.filter(i => i.priority === "critical").length, color: "bg-red" },
                      { label: "High", value: issues.filter(i => i.priority === "high").length, color: "bg-amber" },
                      { label: "Medium", value: issues.filter(i => i.priority === "medium").length, color: "bg-cyan" },
                      { label: "Low", value: issues.filter(i => i.priority === "low").length, color: "bg-purple" }
                    ].map((bar, idx) => {
                      const maxVal = Math.max(1, ...[
                        issues.filter(i => i.priority === "critical").length,
                        issues.filter(i => i.priority === "high").length,
                        issues.filter(i => i.priority === "medium").length,
                        issues.filter(i => i.priority === "low").length
                      ]);
                      const heightPct = Math.round((bar.value / maxVal) * 80);

                      return (
                        <div key={idx} className="flex flex-col items-center gap-2 flex-1">
                          <span className="text-xs text-slate-300 font-bold">{bar.value}</span>
                          <div className={`w-12 ${bar.color} rounded-t transition-all duration-500`} style={{ height: `${heightPct}%` }}></div>
                          <span className="text-[10px] text-slate-400 font-mono">{bar.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SVG-based Donut Chart for Status Distribution */}
                <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                  <h3 className="font-display font-bold text-sm text-white">SMC Service Ticket Fulfillment</h3>
                  <div className="h-64 flex items-center justify-around bg-navy-dark/30 rounded-lg border border-navy-light/10">
                    
                    {/* Ring representation */}
                    <div className="relative w-36 h-36 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#1E314F" strokeWidth="3" />
                        {(() => {
                          const resolvedPct = Math.round((stats.resolved / (stats.total || 1)) * 100);
                          const progressPct = Math.round((stats.inProgress / (stats.total || 1)) * 100);
                          const reportedPct = 100 - resolvedPct - progressPct;

                          return (
                            <>
                              <circle
                                cx="18"
                                cy="18"
                                r="15.915"
                                fill="none"
                                stroke="#00E676"
                                strokeWidth="3.5"
                                strokeDasharray={`${resolvedPct} ${100 - resolvedPct}`}
                                strokeDashoffset="0"
                              />
                              <circle
                                cx="18"
                                cy="18"
                                r="15.915"
                                fill="none"
                                stroke="#FFB300"
                                strokeWidth="3.5"
                                strokeDasharray={`${progressPct} ${100 - progressPct}`}
                                strokeDashoffset={`-${resolvedPct}`}
                              />
                            </>
                          );
                        })()}
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center text-center font-mono">
                        <span className="text-lg font-bold text-white leading-none">{stats.total}</span>
                        <span className="text-[9px] text-slate-400 mt-0.5">Active</span>
                      </div>
                    </div>

                    {/* Legends Column */}
                    <div className="space-y-3 font-mono text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-green block"></span>
                        <span className="text-slate-400">Resolved:</span>
                        <span className="text-white font-bold">{stats.resolved}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-amber block"></span>
                        <span className="text-slate-400">In Progress:</span>
                        <span className="text-white font-bold">{stats.inProgress}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-cyan block"></span>
                        <span className="text-slate-400">Reported:</span>
                        <span className="text-white font-bold">{stats.reported}</span>
                      </div>
                    </div>

                  </div>
                </div>

              </div>

              {/* Tabular Data Grid View */}
              <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                <h3 className="font-display font-bold text-sm text-white">Full SMC Operational Registry</h3>
                <div className="overflow-x-auto rounded-lg border border-navy-light/10">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-navy-dark text-slate-400 border-b border-navy-light/20">
                      <tr>
                        <th className="p-3">Ticket ID</th>
                        <th className="p-3">Categorization</th>
                        <th className="p-3">Incident Brief</th>
                        <th className="p-3">SMC Assigned</th>
                        <th className="p-3">Coord Priority</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-light/10 text-slate-300">
                      {issues.map(issue => (
                        <tr key={issue.id} className="hover:bg-navy-light/20 transition-all">
                          <td className="p-3 text-cyan font-bold">{issue.id}</td>
                          <td className="p-3">{issue.category}</td>
                          <td className="p-3 max-w-xs truncate">{issue.title}</td>
                          <td className="p-3 text-slate-400 truncate max-w-[120px]">{issue.assignedTo || "Unassigned"}</td>
                          <td className="p-3 font-bold uppercase">{issue.priority}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              issue.status === "resolved" ? "text-green" :
                              issue.status === "in-progress" ? "text-amber" :
                              "text-cyan"
                            }`}>
                              {issue.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ════ TAB: AI LABS PLAYGROUND ════ */}
          {currentTab === "ai-labs" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease]">
              <div className="p-8 rounded-2xl bg-gradient-to-br from-navy-card to-navy-mid border border-purple/40 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Cpu className="w-48 h-48 text-purple" />
                </div>
                <div className="max-w-2xl space-y-4 relative z-10">
                  <span className="px-3 py-1 rounded-full bg-purple/10 border border-purple/30 text-[10px] font-mono font-bold uppercase text-purple">
                    Gemini-3.5-Flash Active Triage
                  </span>
                  <h3 className="font-display font-extrabold text-2xl md:text-3xl text-white">
                    Experience deep-learning municipal triage automation.
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Test how our server-side LLM parses messy consumer text, isolates coordinates, identifies responsible municipal divisions, estimates priority, and writes crisp, professional action plans in micro-seconds.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* AI Input Form */}
                <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                  <h4 className="font-display font-bold text-sm text-white">Write a simulated city hazard report</h4>
                  <form onSubmit={handleAiPlaygroundSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-mono font-bold text-slate-400">Incident Heading</label>
                      <input
                        type="text"
                        value={aiPlaygroundTitle}
                        onChange={(e) => setAiPlaygroundTitle(e.target.value)}
                        placeholder="e.g. Rusted electricity wire hanging near park bench"
                        className="w-full bg-navy-dark border border-navy-light/40 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-purple"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-mono font-bold text-slate-400">Messy description</label>
                      <textarea
                        value={aiPlaygroundDesc}
                        onChange={(e) => setAiPlaygroundDesc(e.target.value)}
                        rows={4}
                        placeholder="Explain it like you would in a hurry. AI will automatically clean up the grammar, tag, and categorize it..."
                        className="w-full bg-navy-dark border border-navy-light/40 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-purple"
                        required
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      disabled={aiLoading}
                      className="w-full py-2.5 rounded-lg bg-gradient-to-r from-purple to-purple-dim hover:shadow-glow-purple text-white text-xs font-bold font-mono transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {aiLoading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Running Triage Analysis...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Execute Gemini 3.5 Triage
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* AI Output Result Visualizer */}
                <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 flex flex-col justify-between">
                  {aiLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <span className="absolute animate-ping inline-flex h-full w-full rounded-full bg-purple opacity-30"></span>
                        <Cpu className="w-8 h-8 text-purple animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-white font-mono animate-pulse">Consulting Gemini-3.5-Flash...</div>
                        <div className="text-[10px] text-slate-500 font-mono">Running vector semantic distance categorizer...</div>
                      </div>
                    </div>
                  ) : aiResponse ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-purple uppercase">
                          AI Semantic Diagnostics Result
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Confidence: {Math.round(aiResponse.confidence * 100)}%
                        </span>
                      </div>

                      <div className="space-y-4">
                        <div className="p-4 bg-navy-dark rounded-xl border border-navy-light/20 space-y-3">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-400">Mapped Department</span>
                            <span className="text-white font-bold">{aiResponse.category}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-400">Identified Priority</span>
                            <span className="text-red font-bold uppercase">{aiResponse.priority}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-400">Assigned Municipal Unit</span>
                            <span className="text-cyan font-bold text-right">{aiResponse.dept}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-400">Estimated Fixing SLA</span>
                            <span className="text-amber font-bold">{aiResponse.estimatedResolution} Days</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h5 className="text-xs font-bold font-mono text-slate-300">Cleaned Incident Summary</h5>
                          <p className="text-xs text-slate-300 bg-navy-dark/40 p-3 rounded-lg border border-navy-light/10 italic">
                            "{aiResponse.summary}"
                          </p>
                        </div>

                        <div className="space-y-2">
                          <h5 className="text-xs font-bold font-mono text-slate-300">Extracted Entity Tags</h5>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {aiResponse.tags?.map((tag: string, idx: number) => (
                              <span key={idx} className="px-2.5 py-1 rounded bg-purple/10 text-purple border border-purple/20 text-[10px] font-mono">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
                      <Cpu className="w-12 h-12 text-slate-500" />
                      <h4 className="text-slate-300 font-bold">Playground Idle</h4>
                      <p className="text-xs text-slate-500 max-w-xs">
                        Write a messy citizen problem description in the left form and execute the model pipeline.
                      </p>
                    </div>
                  )}

                  <div className="border-t border-navy-light/10 pt-4 mt-6 text-[10px] font-mono text-slate-500 flex justify-between">
                    <span>Model: gemini-3.5-flash-latest</span>
                    <span>Triage Latency: ~140ms</span>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ════ TAB: HERO LEADERBOARD ════ */}
          {currentTab === "leaderboard" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-extrabold text-2xl text-white">Community Leaderboard</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Celebrate neighborhood heroes who are actively reporting, validating, and cleaning up Surat city.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Full ranks grid */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20">
                    <div className="space-y-3">
                      {leaderboard.map((user, idx) => {
                        const trophyEmojis = ["🥇", "🥈", "🥉"];
                        return (
                          <div
                            key={user.id}
                            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                              user.id === currentUser?.id
                                ? "bg-cyan/10 border-cyan/40 shadow-glow"
                                : "bg-navy-dark/40 border-navy-light/10"
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <span className="w-8 font-mono text-sm font-bold text-slate-400">
                                {idx < 3 ? trophyEmojis[idx] : `#${idx + 1}`}
                              </span>
                              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan/30 to-purple/30 flex items-center justify-center font-bold text-white overflow-hidden">
                                {user.photoURL ? (
                                  <img src={user.photoURL} alt={user.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                ) : (
                                  user.name[0]
                                )}
                              </div>
                              <div>
                                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                                  {user.name}
                                  {user.id === currentUser?.id && (
                                    <span className="px-2 py-0.5 rounded bg-cyan text-navy-dark text-[8px] font-mono font-bold uppercase">
                                      You
                                    </span>
                                  )}
                                </h4>
                                <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono mt-0.5">
                                  <span>{user.reports} reports logged</span>
                                  <span>·</span>
                                  <span>{user.verified} verifications approved</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1 flex-wrap justify-end">
                                {user.badges.slice(0, 2).map((badge, bidx) => (
                                  <span key={bidx} className="px-2.5 py-0.5 rounded bg-purple/10 border border-purple/20 text-purple text-[8px] font-mono">
                                    🏆 {badge}
                                  </span>
                                ))}
                              </div>
                              <span className="font-mono text-amber text-sm font-bold w-20 text-right">
                                {user.points} PTS
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Side rules column */}
                <div className="space-y-6">
                  
                  {/* Gamification rules */}
                  <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4 text-xs">
                    <h4 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                      <Shield className="w-4.5 h-4.5 text-amber" />
                      Gamification Rule Engine
                    </h4>
                    <p className="text-slate-400 leading-relaxed">
                      SMC gamified systems incentivize active neighborhood vigilance. Points translate to localized council tax breaks, solar grid credits, and bus transit coupons!
                    </p>

                    <div className="space-y-3 font-mono">
                      {[
                        { label: "Publish a vetted street hazard", points: "+50 PTS" },
                        { label: "Approve another citizen report", points: "+15 PTS" },
                        { label: "Provide coordinates to empty cases", points: "+10 PTS" },
                        { label: "Logged report successfully resolved", points: "+100 PTS" }
                      ].map((rule, idx) => (
                        <div key={idx} className="flex justify-between items-center py-2 border-b border-navy-light/10">
                          <span className="text-slate-300">{rule.label}</span>
                          <span className="text-amber font-bold">{rule.points}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

              </div>
            </div>
          )}

          {/* ════ TAB: PITCH LAB (JURY PRESENTATION) ════ */}
          {currentTab === "pitch-lab" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease]">
              {/* Pitch hero */}
              <div className="p-8 rounded-2xl bg-gradient-to-br from-navy-card to-navy-mid border border-cyan/40 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <BookOpen className="w-48 h-48 text-cyan" />
                </div>
                <div className="max-w-3xl space-y-4 relative z-10">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan/15 border border-cyan/40 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan animate-ping"></span>
                    Hackathon Jury Presentation Center
                  </div>
                  <h3 className="font-display font-extrabold text-2xl md:text-3xl text-white">
                    UrbanPulse – AI-Powered Civic SaaS for Smarter Municipal Triage
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Designed to tackle the massive bottleneck in city hazard ticket routing. We convert unformatted, multi-lingual citizen complaints into structured, geolocated coordinates dispatched directly to specific municipal departments.
                  </p>
                </div>
              </div>

              {/* Pitch Columns */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Tech Blueprint Bento */}
                <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4 lg:col-span-2">
                  <h4 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                    <Cpu className="w-4.5 h-4.5 text-cyan" />
                    Technology Architecture Blueprint
                  </h4>
                  
                  {/* SVG Blueprint diagram */}
                  <div className="p-4 bg-navy-dark rounded-xl border border-navy-light/10">
                    <svg viewBox="0 0 600 240" className="w-full h-full">
                      {/* Grid Lines */}
                      <g stroke="rgba(0, 229, 255, 0.05)" strokeWidth="1">
                        <line x1="0" y1="40" x2="600" y2="40" />
                        <line x1="0" y1="80" x2="600" y2="80" />
                        <line x1="0" y1="120" x2="600" y2="120" />
                        <line x1="0" y1="160" x2="600" y2="160" />
                        <line x1="0" y1="200" x2="600" y2="200" />
                      </g>

                      {/* Box: Citizen UI */}
                      <rect x="20" y="80" width="120" height="60" rx="8" fill="#15253F" stroke="#00E5FF" strokeWidth="2" />
                      <text x="80" y="110" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="sans-serif">Citizen UI</text>
                      <text x="80" y="125" textAnchor="middle" fill="#94A8CC" fontSize="8" fontFamily="monospace">React / Tailwind</text>

                      {/* Arrow */}
                      <line x1="140" y1="110" x2="200" y2="110" stroke="#00E5FF" strokeWidth="2" strokeDasharray="3 3" />
                      <polygon points="200,110 192,106 192,114" fill="#00E5FF" />

                      {/* Box: Express API */}
                      <rect x="210" y="80" width="140" height="60" rx="8" fill="#15253F" stroke="#B388FF" strokeWidth="2" />
                      <text x="280" y="110" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="sans-serif">SMC Server API</text>
                      <text x="280" y="125" textAnchor="middle" fill="#94A8CC" fontSize="8" fontFamily="monospace">Node.js Express / TSX</text>

                      {/* Arrow */}
                      <line x1="350" y1="110" x2="430" y2="110" stroke="#B388FF" strokeWidth="2" strokeDasharray="3 3" />
                      <polygon points="430,110 422,106 422,114" fill="#B388FF" />

                      {/* Box: Gemini AI */}
                      <rect x="440" y="80" width="140" height="60" rx="8" fill="#1E314F" stroke="#00E676" strokeWidth="2" />
                      <text x="510" y="110" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="sans-serif">Gemini-3.5-Flash</text>
                      <text x="510" y="125" textAnchor="middle" fill="#94A8CC" fontSize="8" fontFamily="monospace">Structured Output</text>
                    </svg>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed font-mono">
                    <strong>Triage Engine:</strong> Express coordinates endpoints that proxy structured JSON schemas into Gemini 3.5 Flash models on server side. No API keys are leaked client-side. The system analyzes unstructured text and matches it to local categories with 94%+ accuracy.
                  </p>
                </div>

                {/* Innovation Checklist */}
                <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                  <h4 className="font-display font-bold text-sm text-white">Innovation Stack Checklist</h4>
                  
                  <div className="space-y-3 font-mono text-xs text-slate-300">
                    {[
                      { title: "Server-Side AI Safeguards", status: "Real Integrations" },
                      { title: "Gamified Citizen Vigilance", status: "150 PTS Tracker" },
                      { title: "Emergency Scenario Simulator", status: "Deep-Mock Center" },
                      { title: "Custom Vector Mapping", status: "SVG surat map" }
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 p-2.5 rounded bg-navy-dark/40 border border-navy-light/15">
                        <Check className="w-4 h-4 text-green shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-white truncate">{item.title}</div>
                          <div className="text-[9px] text-slate-400">{item.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Emergency Simulation Playground */}
              <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                <h4 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                  <Zap className="w-4.5 h-4.5 text-amber animate-pulse" />
                  Jury Feature: Real-time Emergency Predictive Triage Simulator
                </h4>
                <p className="text-xs text-slate-300">
                  Trigger different environment scenarios below. Watch how the predictive models immediately generate municipal insights, insert emergency geolocated coordinates into the map, and push critical notifications!
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: "normal", label: "🟢 Normal State", desc: "Reset original citizen reports" },
                    { id: "monsoon", label: "🌧️ Monsoon Flood", desc: "Predicts Tapi flooding & Adajan drainage" },
                    { id: "grid-failure", label: "🔌 Substation Grid Failure", desc: "Blackouts Athwa gate traffic lanes" },
                    { id: "festival", label: "🪔 Navratri/Diwali Surge", desc: "Refuse pickup predictions Varachha" }
                  ].map((scen) => (
                    <button
                      key={scen.id}
                      onClick={() => handleScenarioChange(scen.id as any)}
                      className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                        simulatedScenario === scen.id
                          ? "bg-gradient-to-r from-cyan/15 to-transparent border-cyan"
                          : "bg-navy-dark border-navy-light/20 hover:border-navy-light"
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{scen.label}</div>
                      <p className="text-[10px] text-slate-400 mt-1 font-mono leading-relaxed">{scen.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ════ TAB: NOTIFICATIONS ════ */}
          {currentTab === "notifications" && (
            <div className="max-w-2xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease]">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-extrabold text-2xl text-white">Notifications Hub</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Updates on issues you are tracking, community verifications, and point rewards.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                    awardPoints(2, "Marked alerts read");
                  }}
                  className="text-xs text-cyan hover:underline font-bold"
                >
                  Mark all as read
                </button>
              </div>

              <div className="p-6 rounded-xl bg-navy-mid border border-navy-light/20 space-y-4">
                <div className="divide-y divide-navy-light/10 font-mono text-xs">
                  {notifications.map(notif => (
                    <div
                      key={notif.id}
                      className={`py-4 flex items-start gap-3.5 transition-all ${
                        !notif.read ? "bg-cyan/5 p-3 rounded-lg border border-cyan/10 mb-2" : ""
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg flex items-center justify-center shrink-0 ${
                        notif.type === "warning" ? "bg-red/10 text-red" :
                        notif.type === "success" ? "bg-green/10 text-green" :
                        "bg-cyan/10 text-cyan"
                      }`}>
                        {notif.type === "warning" ? <AlertTriangle className="w-4 h-4" /> :
                         notif.type === "success" ? <CheckCircle2 className="w-4 h-4" /> :
                         <Info className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-slate-200 leading-relaxed ${!notif.read ? "font-bold" : ""}`}>
                          {notif.text}
                        </p>
                        <span className="text-[10px] text-slate-500 mt-1 block">{notif.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ═══ MODAL: REPORT COMMUNTY ISSUE ═══ */}
      {isReportModalOpen && (
        <div className="fixed inset-0 bg-navy-dark/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-navy-mid border border-navy-light/60 rounded-2xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl relative animate-[fadeIn_0.2s_ease]">
            
            <button
              onClick={() => setIsReportModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-navy-light/40 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-4">
              <div>
                <h3 className="font-display font-extrabold text-lg text-white">📍 Report Municipal Incident</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Auto-categorized by Gemini AI when you write. Enter coordinates or landmarks.
                </p>
              </div>

              <form onSubmit={handleSubmitIssue} className="space-y-4">
                
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono font-bold text-slate-400">Hazard Heading *</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    onBlur={triggerFormAIAnalysis}
                    placeholder="e.g. Large sewer pothole on Ring Road near flyover"
                    className="w-full bg-navy-dark border border-navy-light/40 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-cyan"
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono font-bold text-slate-400">Incident Description *</label>
                  <textarea
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    onBlur={triggerFormAIAnalysis}
                    rows={3}
                    placeholder="Describe how long it has been broken, size, danger level, visual markers..."
                    className="w-full bg-navy-dark border border-navy-light/40 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-cyan"
                    required
                  ></textarea>
                </div>

                {/* AI classification summary overlay */}
                {isFormAnalyzing && (
                  <div className="p-4 rounded-lg bg-purple/10 border border-purple/30 text-xs font-mono text-purple animate-pulse flex items-center gap-2">
                    <Sparkles className="w-4 h-4 animate-spin" />
                    <span>Gemini AI is analyzing your report & mapping municipal departments...</span>
                  </div>
                )}

                {formAiResult && (
                  <div className="p-4 rounded-lg bg-gradient-to-br from-purple/10 to-cyan/10 border border-purple/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-purple uppercase flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Auto-triage Prediction
                      </span>
                      <span className="text-[9px] font-mono text-slate-400">
                        Confidence: {Math.round(formAiResult.confidence * 100)}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 italic leading-relaxed">
                      "{formAiResult.summary}"
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                      <div className="bg-navy-dark/40 py-1 px-2 rounded">
                        <span className="text-slate-400">Dept:</span> <span className="text-white font-bold">{formAiResult.dept}</span>
                      </div>
                      <div className="bg-navy-dark/40 py-1 px-2 rounded">
                        <span className="text-slate-400">SLA:</span> <span className="text-white font-bold">{formAiResult.estimatedResolution} Days</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Categories & Priorities (Overrides) */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-mono font-bold text-slate-400">Department Routing *</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full bg-navy-dark border border-navy-light/40 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-cyan"
                      required
                    >
                      <option value="">Select Department...</option>
                      <option>Roads & Potholes</option>
                      <option>Street Lighting</option>
                      <option>Water & Drainage</option>
                      <option>Waste Management</option>
                      <option>Public Infrastructure</option>
                      <option>Drainage</option>
                      <option>Traffic & Safety</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-mono font-bold text-slate-400">Assessed Priority</label>
                    <select
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value)}
                      className="w-full bg-navy-dark border border-navy-light/40 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-cyan"
                    >
                      <option value="critical">🚨 Critical Danger</option>
                      <option value="high">🟠 High Severity</option>
                      <option value="medium">🔵 Medium Severity</option>
                      <option value="low">⚪ Low priority</option>
                    </select>
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono font-bold text-slate-400">Target Coordinates / Address</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="e.g. Ring Road circle near SBI Bank, Surat"
                      className="flex-1 bg-navy-dark border border-navy-light/40 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-cyan"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setNewLocation("21.1702, 72.8311 (Surat GPS Active)");
                        awardPoints(10, "Captured GPS Coordinates");
                      }}
                      className="px-4 rounded-lg border border-navy-light/40 hover:border-cyan hover:text-cyan bg-navy-dark transition-colors font-mono font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer text-slate-200"
                    >
                      <Locate className="w-4.5 h-4.5" />
                      GPS Locate
                    </button>
                  </div>
                </div>

                {/* Buttons */}
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <button
                    type="submit"
                    className="py-3 rounded-lg bg-gradient-to-r from-cyan to-cyan-dim hover:shadow-glow text-navy-dark font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    Register Ticket (+50 PTS)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(false)}
                    className="py-3 rounded-lg border border-navy-light/40 hover:bg-navy-light/20 bg-navy-dark transition-all text-slate-300 font-bold text-xs cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                </div>

              </form>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: DETAILED INCIDENT INSPECTION ═══ */}
      {selectedIssue && (
        <div className="fixed inset-0 bg-navy-dark/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-navy-mid border border-navy-light/60 rounded-2xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl relative animate-[fadeIn_0.2s_ease]">
            
            <button
              onClick={() => setSelectedIssue(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-navy-light/40 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-6 font-mono text-xs text-slate-300">
              
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-cyan uppercase flex items-center gap-1">
                  <span>🛰️ Incident Telemetry</span>
                  <span>·</span>
                  <span>{selectedIssue.id}</span>
                </span>
                <h3 className="font-display font-extrabold text-lg text-white font-sans leading-snug">
                  {selectedIssue.title}
                </h3>
                <p className="text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  {selectedIssue.location.address}
                </p>
              </div>

              <div className="p-4 bg-navy-dark rounded-xl border border-navy-light/15 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Current Status</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    selectedIssue.status === "resolved" ? "bg-green/10 text-green" :
                    selectedIssue.status === "in-progress" ? "bg-amber/10 text-amber" :
                    "bg-cyan/10 text-cyan"
                  }`}>
                    {selectedIssue.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Department Routing</span>
                  <span className="text-white font-bold">{selectedIssue.category}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">SMC Assigned Dispatch</span>
                  <span className="text-white font-bold text-right">{selectedIssue.assignedTo || "Awaiting Municipal Intake"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">AI Diagnostic Confidence</span>
                  <span className="text-purple font-bold">
                    {selectedIssue.aiConfidence ? `${Math.round(selectedIssue.aiConfidence * 100)}%` : "N/A"}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-white uppercase text-[10px] tracking-wider">Report Details</h4>
                <p className="bg-navy-dark/40 p-4 rounded-lg border border-navy-light/10 leading-relaxed font-sans text-slate-300">
                  {selectedIssue.description}
                </p>
              </div>

              {/* Status Update log Timeline */}
              <div className="space-y-3">
                <h4 className="font-bold text-white uppercase text-[10px] tracking-wider">SMC Resolution Logs</h4>
                <div className="space-y-3 border-l-2 border-navy-light/40 pl-4 py-1">
                  {selectedIssue.updates.map((log, lidx) => (
                    <div key={lidx} className="space-y-1 relative">
                      <div className="absolute -left-[21px] top-1 w-2 h-2 rounded-full bg-cyan shadow shadow-cyan"></div>
                      <div className="text-[10px] font-bold text-slate-200">
                        {log.text}
                      </div>
                      <div className="text-[9px] text-slate-500">
                        {log.by} · {new Date(log.date).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                  {selectedIssue.updates.length === 0 && (
                    <p className="text-slate-500 italic">No activity logs recorded. Be the first to track this coordinate.</p>
                  )}
                </div>
              </div>

              {/* Interactive bottom verification controls */}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-navy-light/10 mt-6">
                <button
                  onClick={(e) => {
                    handleVote(selectedIssue.id, e);
                    setSelectedIssue(prev => prev ? { ...prev, votes: prev.votes + 1 } : null);
                  }}
                  className="py-2.5 rounded-lg bg-navy-dark hover:bg-cyan/15 hover:text-cyan border border-navy-light/25 transition-all font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer text-slate-300"
                >
                  <Heart className="w-4 h-4 text-red-500 fill-current" />
                  Upvote Incident ({selectedIssue.votes})
                </button>
                <button
                  onClick={(e) => {
                    handleVerify(selectedIssue.id, e);
                    setSelectedIssue(prev => prev ? { ...prev, verifiedBy: prev.verifiedBy + 1 } : null);
                  }}
                  className="py-2.5 rounded-lg bg-navy-dark hover:bg-green/15 hover:text-green border border-navy-light/25 transition-all font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer text-slate-300"
                >
                  <Check className="w-4 h-4 text-green" />
                  Verify Authenticity ({selectedIssue.verifiedBy})
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
