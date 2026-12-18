"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  LayoutDashboard,
  AlertTriangle,
  ClipboardCheck,
  BarChart3,
  Wallet,
  History,
  Users,
  Database,
  LogOut,
  Download,
  Printer,
  Plus,
  Search,
  Edit3,
  Save,
  Trash2,
  X,
  ShieldCheck,
  ArrowRight,
  Check,
} from "lucide-react";
import { INITIAL_STATE, SEGMENTS } from "@/lib/initialData";
import {
  NufrepAppState,
  UserRole,
  IssueReport,
  TerminPlan,
  WeeklyReport,
} from "@/lib/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import CurveChart from "@/components/CurveChart";

type MenuTab =
  | "dashboard"
  | "kendala"
  | "mingguan"
  | "fisik"
  | "anggaran"
  | "rekap"
  | "pengguna"
  | "database";

type DatabaseSubTab = "info" | "plan" | "items";

type SegmentStatusLabel =
  | "Belum mulai"
  | "Aman"
  | "Perlu Perhatian"
  | "Terlambat";

function PuLogoIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} rounded-lg shadow shrink-0`}
      aria-label="Logo Kementerian Pekerjaan Umum"
    >
      <rect x="0" y="0" width="100" height="100" fill="#FDB913" />
      <rect
        x="3"
        y="3"
        width="94"
        height="94"
        fill="none"
        stroke="#001489"
        strokeWidth="4.5"
      />
      <path
        d="M 21 8 H 58 V 55 C 58 67 66 74 75 74 C 83 74 88 68 88 59 H 93 V 92 H 57 C 57 79 47 70 35 70 C 23 70 14 79 14 92 H 7 V 57 H 21 C 38 57 50 45 50 32 C 50 20 39 13 21 13 Z"
        fill="#001489"
      />
    </svg>
  );
}

function ProgressDonut({
  percent,
  size = 64,
  strokeWidth = 7,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
}) {
  const clamped = Math.min(100, Math.max(0, percent || 0));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#4338CA"
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-[#4338CA]">
        {clamped.toFixed(1).replace(".", ",")}%
      </span>
    </div>
  );
}

function formatRupiah(num: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num || 0);
}

function formatPercent(num: number, digits = 2): string {
  return `${(num || 0).toFixed(digits).replace(".", ",")}%`;
}

function formatNumber(num: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(num || 0);
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getBreadcrumbLabel(tab: MenuTab): string {
  const map: Record<MenuTab, string> = {
    dashboard: "Dashboard",
    kendala: "Laporan kendala",
    mingguan: "Progres mingguan",
    fisik: "Realisasi fisik",
    anggaran: "Proyeksi anggaran",
    rekap: "Rekapitulasi & Log aktivitas",
    pengguna: "Daftar pengguna",
    database: "Database proyek",
  };
  return map[tab];
}

export default function MonitoringNufrepApp() {
  const [authChecking, setAuthChecking] = useState(true);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [loginInput, setLoginInput] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const kedurusDefaultState: NufrepAppState = useMemo(
    () => ({
      ...INITIAL_STATE,
      projectInfo: {
        ...INITIAL_STATE.projectInfo,
        namaPaket:
          INITIAL_STATE.projectInfo.namaPaket ||
          "Pengendali Banjir Kali Kedurus Di Kota Surabaya",
        lokasi: INITIAL_STATE.projectInfo.lokasi || "Kali Kedurus, Kota Surabaya",
      },
    }),
    []
  );

  const [state, setState] = useState<NufrepAppState>(kedurusDefaultState);
  const [loaded, setLoaded] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [activeTab, setActiveTab] = useState<MenuTab>("dashboard");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedYear, setSelectedYear] = useState("2026-2027");

  const [databaseSubTab, setDatabaseSubTab] = useState<DatabaseSubTab>("items");
  const [planText, setPlanText] = useState("");
  const [editingItems, setEditingItems] = useState(false);
  const [itemSearch, setItemSearch] = useState("");
  const [showAddItemForm, setShowAddItemForm] = useState(false);
  const [newItemDraft, setNewItemDraft] = useState({
    segmentCode: SEGMENTS[0]?.code || "C.1",
    code: "",
    description: "",
    unit: "m3",
    volume: 0,
    unitPrice: 0,
  });

  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [inspectSegment, setInspectSegment] = useState<string | null>(null);
  const [weeklyItemSearch, setWeeklyItemSearch] = useState("");

  const [showIssueForm, setShowIssueForm] = useState(false);
  const [editingIssueId, setEditingIssueId] = useState<string | null>(null);
  const [editIssueDraft, setEditIssueDraft] = useState<{
    segmentCode: string;
    category: IssueReport["category"];
    description: string;
    followedUpBy: string;
    status: IssueReport["status"];
  }>({
    segmentCode: "C.1",
    category: "Hambatan",
    description: "",
    followedUpBy: "-",
    status: "Belum ditindaklanjuti",
  });
  const [newIssue, setNewIssue] = useState({
    segmentCode: "C.1",
    itemCode: "",
    category: "Hambatan" as IssueReport["category"],
    description: "",
  });

  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [newTermin, setNewTermin] = useState({
    stageName: "Termin 1",
    targetDate: "",
    cumulativePercent: 0,
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    const tabActive =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem("nufrep_tab_active")
        : null;

    if (!tabActive) {
      supabase.auth.signOut().finally(() => {
        setSessionEmail(null);
        setAuthChecking(false);
      });
    } else {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user?.email) {
          setSessionEmail(data.session.user.email);
        } else {
          window.sessionStorage.removeItem("nufrep_tab_active");
          setSessionEmail(null);
        }
        setAuthChecking(false);
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (
        session?.user?.email &&
        window.sessionStorage.getItem("nufrep_tab_active")
      ) {
        setSessionEmail(session.user.email);
      } else if (!session) {
        setSessionEmail(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sessionEmail) return;

    async function initLoad() {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from("nufrep_state")
          .select("*")
          .eq("id", "default_project")
          .maybeSingle();

        if (!error) {
          if (data) {
            const merged: NufrepAppState = {
              projectInfo: {
                ...kedurusDefaultState.projectInfo,
                ...(data.project_info || {}),
              },
              planCurve: data.plan_curve || [],
              hpsLocked: Boolean(data.hps_locked),
              hpsItems: data.hps_items?.length
                ? data.hps_items
                : kedurusDefaultState.hpsItems,
              weeklyReports: data.weekly_reports?.length
                ? data.weekly_reports
                : kedurusDefaultState.weeklyReports,
              issues: data.issues || [],
              photos: data.photos || [],
              termins: data.termins || [],
              users: data.users?.length ? data.users : kedurusDefaultState.users,
              logs: data.logs?.length ? data.logs : kedurusDefaultState.logs,
            };
            setState(merged);
            setPlanText(merged.planCurve.join("\n"));
            const latestWeek =
              merged.weeklyReports[merged.weeklyReports.length - 1]?.week || 1;
            setSelectedWeek(latestWeek);
            setIsConnected(true);
            setLoaded(true);
            return;
          } else {
            await supabase.from("nufrep_state").upsert({
              id: "default_project",
              project_info: kedurusDefaultState.projectInfo,
              plan_curve: kedurusDefaultState.planCurve,
              hps_locked: kedurusDefaultState.hpsLocked,
              hps_items: kedurusDefaultState.hpsItems,
              weekly_reports: kedurusDefaultState.weeklyReports,
              issues: kedurusDefaultState.issues,
              photos: kedurusDefaultState.photos,
              termins: kedurusDefaultState.termins,
              users: kedurusDefaultState.users,
              logs: kedurusDefaultState.logs,
              updated_at: new Date().toISOString(),
            });
            setIsConnected(true);
            setLoaded(true);
            return;
          }
        }
      }
      setIsConnected(false);
      setLoaded(true);
    }

    initLoad();
  }, [sessionEmail, kedurusDefaultState]);

  const currentUserRecord = useMemo(() => {
    if (!sessionEmail) return null;
    const cleanSession = sessionEmail.trim().toLowerCase();
    const extractedUsername = cleanSession.endsWith("@nufrep.local")
      ? cleanSession.replace("@nufrep.local", "")
      : cleanSession;

    const matched = state.users.find(
      (u) =>
        u.username.trim().toLowerCase() === extractedUsername ||
        u.email.trim().toLowerCase() === cleanSession
    );
    if (matched) return matched;

    return {
      id: "auth-user",
      name: extractedUsername,
      username: extractedUsername,
      role: "Pimpinan" as UserRole,
      email: "",
      wa: "",
    };
  }, [sessionEmail, state.users]);

  const currentRole: UserRole = currentUserRecord?.role || "Pimpinan";
  const currentDisplayName =
    currentUserRecord?.name || sessionEmail || "Pengguna";

  const saveState = async (updater: (prev: NufrepAppState) => NufrepAppState) => {
    setState((prev) => {
      const next = updater(prev);
      if (isSupabaseConfigured && supabase) {
        supabase
          .from("nufrep_state")
          .upsert({
            id: "default_project",
            project_info: next.projectInfo,
            plan_curve: next.planCurve,
            hps_locked: next.hpsLocked,
            hps_items: next.hpsItems,
            weekly_reports: next.weeklyReports,
            issues: next.issues,
            photos: next.photos,
            termins: next.termins,
            users: next.users,
            logs: next.logs,
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => {
            setIsConnected(!error);
          });
      }
      return next;
    });
  };

  const addLog = (
    actionText: string,
    prevState: NufrepAppState
  ): NufrepAppState["logs"] => {
    const now = new Date();
    const ts = `${String(now.getDate()).padStart(2, "0")}/${String(
      now.getMonth() + 1
    ).padStart(2, "0")}/${String(now.getFullYear()).slice(-2)}, ${String(
      now.getHours()
    ).padStart(2, "0")}.${String(now.getMinutes()).padStart(2, "0")}`;
    const actorLabel = `${currentRole} (${currentDisplayName})`;
    return [
      { id: `log-${Date.now()}`, timestamp: ts, actor: actorLabel, action: actionText },
      ...prevState.logs,
    ];
  };

  const totalItemsAmount = useMemo(() => {
    return state.hpsItems.reduce((acc, it) => acc + it.volume * it.unitPrice, 0);
  }, [state.hpsItems]);

  const filledItemsCount = useMemo(() => {
    return state.hpsItems.filter((it) => it.volume > 0 && it.unitPrice > 0).length;
  }, [state.hpsItems]);

  const getCumulativeVolumeForItem = (
    itemId: string,
    upToWeek: number,
    includeDraft = false
  ) => {
    let sum = 0;
    for (const rep of state.weeklyReports) {
      if (rep.week <= upToWeek && (rep.status === "Disetujui" || includeDraft)) {
        sum += rep.volumes[itemId] || 0;
      }
    }
    return sum;
  };

  const approvedWeeks = useMemo(() => {
    return state.weeklyReports
      .filter((r) => r.status === "Disetujui")
      .sort((a, b) => a.week - b.week);
  }, [state.weeklyReports]);

  const latestApprovedWeek =
    approvedWeeks.length > 0 ? approvedWeeks[approvedWeeks.length - 1].week : 0;

  const overallRealizationPercent = useMemo(() => {
    if (totalItemsAmount <= 0) return 0;
    let realizedValue = 0;
    for (const it of state.hpsItems) {
      const cumVol = getCumulativeVolumeForItem(it.id, latestApprovedWeek, false);
      const effectiveVol = Math.min(it.volume, cumVol);
      realizedValue += effectiveVol * it.unitPrice;
    }
    return (realizedValue / totalItemsAmount) * 100;
  }, [state.hpsItems, totalItemsAmount, latestApprovedWeek, state.weeklyReports]);

  const actualCurvePoints = useMemo(() => {
    if (totalItemsAmount <= 0) return [];
    return approvedWeeks.map((rep) => {
      let val = 0;
      for (const it of state.hpsItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, rep.week, false);
        val += Math.min(it.volume, cumVol) * it.unitPrice;
      }
      return { week: rep.week, percent: (val / totalItemsAmount) * 100 };
    });
  }, [approvedWeeks, state.hpsItems, totalItemsAmount]);

  const segmentStats = useMemo(() => {
    const planTarget =
      latestApprovedWeek > 0 && state.planCurve[latestApprovedWeek - 1] !== undefined
        ? state.planCurve[latestApprovedWeek - 1]
        : null;

    return SEGMENTS.map((seg) => {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      const segTotalRp = segItems.reduce((s, it) => s + it.volume * it.unitPrice, 0);
      const weight = totalItemsAmount > 0 ? (segTotalRp / totalItemsAmount) * 100 : 0;

      let segRealizedRp = 0;
      for (const it of segItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, latestApprovedWeek, false);
        segRealizedRp += Math.min(it.volume, cumVol) * it.unitPrice;
      }
      const segProgress = segTotalRp > 0 ? (segRealizedRp / segTotalRp) * 100 : 0;
      const openIssues = state.issues.filter(
        (iss) => iss.segmentCode === seg.code && iss.status !== "Selesai"
      ).length;

      let statusLabel: SegmentStatusLabel = "Belum mulai";
      if (latestApprovedWeek > 0 || segProgress > 0) {
        if (planTarget !== null && segProgress < planTarget - 10) {
          statusLabel = "Terlambat";
        } else if (openIssues > 0) {
          statusLabel = "Perlu Perhatian";
        } else {
          statusLabel = "Aman";
        }
      }

      return {
        ...seg,
        totalRp: segTotalRp,
        weight,
        progress: segProgress,
        contribution: (segProgress * weight) / 100,
        openIssues,
        statusLabel,
      };
    });
  }, [
    state.hpsItems,
    state.planCurve,
    totalItemsAmount,
    latestApprovedWeek,
    state.issues,
    state.weeklyReports,
  ]);

  const filteredSegmentStats = useMemo(() => {
    return segmentStats.filter((seg) => {
      if (selectedSegment !== "ALL" && seg.code !== selectedSegment) return false;
      if (selectedStatus !== "ALL" && seg.statusLabel !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !seg.code.toLowerCase().includes(q) &&
          !seg.name.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [segmentStats, selectedSegment, selectedStatus, searchQuery]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!isSupabaseConfigured || !supabase) {
      setLoginError("Konfigurasi Supabase belum tersambung.");
      return;
    }
    setLoginLoading(true);
    const rawInput = loginInput.trim().toLowerCase();
    const resolvedEmail = rawInput.includes("@")
      ? rawInput
      : `${rawInput}@nufrep.local`;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: loginPassword,
    });
    setLoginLoading(false);
    if (error) {
      setLoginError("Username atau kata sandi tidak sesuai.");
      return;
    }
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("nufrep_tab_active", "1");
    }
    if (data.user?.email) {
      setSessionEmail(data.user.email);
    }
  };

  const handleLogout = async () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("nufrep_tab_active");
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSessionEmail(null);
    setLoaded(false);
  };

  const parseNumericCell = (val: unknown): number => {
    if (typeof val === "number") return Number.isFinite(val) ? val : 0;
    if (val === null || val === undefined) return 0;
    const cleaned = String(val)
      .replace(/Rp/gi, "")
      .replace(/\s+/g, "")
      .replace(/\.(?=\d{3}(\D|$))/g, "")
      .replace(",", ".");
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : 0;
  };

  const handleDownloadItemsTemplate = () => {
    const aoa: (string | number | null)[][] = [
      [
        "Kode",
        "Bagian",
        "Uraian Pekerjaan",
        "Satuan",
        "Volume",
        "Harga Satuan (Rp)",
        "Jumlah (Rp)",
      ],
    ];

    for (const seg of SEGMENTS) {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      if (segItems.length === 0) continue;

      aoa.push([seg.code, seg.code, seg.name, null, null, null, null]);

      for (const it of segItems) {
        aoa.push([
          it.code,
          it.segmentCode,
          it.description,
          it.unit,
          it.volume,
          it.unitPrice,
          it.volume * it.unitPrice,
        ]);
      }
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = [
      { wch: 12 },
      { wch: 10 },
      { wch: 64 },
      { wch: 10 },
      { wch: 14 },
      { wch: 20 },
      { wch: 22 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Item_Pekerjaan");
    XLSX.writeFile(wb, "Template Item Pekerjaan - Kali Kedurus Surabaya.xlsx");
  };

  const handleImportItemsExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);

      const pickValue = (row: Record<string, unknown>, keys: string[]) => {
        for (const k of keys) {
          if (
            row[k] !== undefined &&
            row[k] !== null &&
            String(row[k]).trim() !== ""
          ) {
            return row[k];
          }
        }
        return undefined;
      };

      const inferSegment = (code: string, rawSeg?: unknown) => {
        const segStr = String(rawSeg ?? "").trim();
        if (SEGMENTS.some((s) => s.code === segStr)) return segStr;
        const matched = SEGMENTS.find((s) => code.startsWith(s.code));
        return matched ? matched.code : SEGMENTS[0]?.code || "C.1";
      };

      let matchedCount = 0;
      let addedCount = 0;
      let skippedCount = 0;

      saveState((prev) => {
        const nextItems = [...prev.hpsItems];

        for (const r of rows) {
          const code = String(
            pickValue(r, ["Kode", "KODE", "No.", "NO."]) ?? ""
          ).trim();
          const desc = String(
            pickValue(r, [
              "Uraian Pekerjaan",
              "Uraian",
              "URAIAN",
              "ITEM PEKERJAAN",
            ]) ?? ""
          ).trim();

          if (!code && !desc) continue;

          const upperDesc = desc.toUpperCase();
          if (
            upperDesc.startsWith("SUB - TOTAL") ||
            upperDesc.startsWith("SUB TOTAL") ||
            code === "-" ||
            code.startsWith("*")
          ) {
            skippedCount++;
            continue;
          }

          const rawVol = pickValue(r, [
            "Volume",
            "VOLUME",
            "Vol. Kontrak",
            "Kontrak",
            "Semula",
            "Menjadi",
          ]);
          const rawPrice = pickValue(r, [
            "Harga Satuan (Rp)",
            "Harga Satuan",
            "HARGA_SATUAN",
            "Harga",
          ]);

          const hasNumericInput = rawVol !== undefined || rawPrice !== undefined;
          const vol = Math.max(0, parseNumericCell(rawVol));
          const price = Math.max(0, parseNumericCell(rawPrice));
          const unit = String(
            pickValue(r, ["Satuan", "SATUAN", "Sat"]) ?? "m3"
          ).trim();
          const segmentCode = inferSegment(
            code,
            pickValue(r, ["Bagian", "Segment", "segmentCode"])
          );

          const existingIdx = nextItems.findIndex(
            (it) =>
              (code !== "" && it.code.trim() === code) ||
              (code === "" && desc !== "" && it.description.trim() === desc)
          );

          if (existingIdx >= 0) {
            matchedCount++;
            nextItems[existingIdx] = {
              ...nextItems[existingIdx],
              code: code || nextItems[existingIdx].code,
              segmentCode,
              description: desc || nextItems[existingIdx].description,
              unit: unit || nextItems[existingIdx].unit,
              volume: hasNumericInput ? vol : nextItems[existingIdx].volume,
              unitPrice:
                rawPrice !== undefined ? price : nextItems[existingIdx].unitPrice,
            };
          } else if (code && desc) {
            addedCount++;
            nextItems.push({
              id: `item-${Date.now()}-${addedCount}-${Math.random()
                .toString(36)
                .slice(2, 6)}`,
              code,
              segmentCode,
              description: desc,
              unit: unit || "Ls",
              volume: vol,
              unitPrice: price,
              ahsp: "",
            });
          }
        }

        return {
          ...prev,
          hpsItems: nextItems,
          logs: addLog(
            `mengimpor item pekerjaan dari Excel (${matchedCount} diperbarui, ${addedCount} ditambah, ${skippedCount} dilewati)`,
            prev
          ),
        };
      });

      e.target.value = "";
      alert(
        `Impor Excel selesai: ${matchedCount} item diperbarui, ${addedCount} item baru ditambahkan, ${skippedCount} baris header/subtotal dilewati.`
      );
    };
    reader.readAsBinaryString(file);
  };

  const handleDownloadPlanTemplate = () => {
    const totalWeeks = Math.max(40, state.planCurve.length || 40);
    const aoa: (string | number | null)[][] = [
      ["Minggu ke", "Rencana kumulatif (%)", "Tanggal mulai minggu"],
    ];

    const spmkDate = state.projectInfo.tanggalSpmk
      ? new Date(state.projectInfo.tanggalSpmk)
      : null;

    for (let i = 0; i < totalWeeks; i++) {
      let weekStartStr: string | null = null;
      if (spmkDate && !isNaN(spmkDate.getTime())) {
        const d = new Date(spmkDate);
        d.setDate(d.getDate() + i * 7);
        weekStartStr = d.toISOString().split("T")[0];
      }
      aoa.push([i + 1, state.planCurve[i] ?? null, weekStartStr]);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = [{ wch: 14 }, { wch: 24 }, { wch: 22 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Jadwal rencana");
    XLSX.writeFile(wb, "Template jadwal rencana NUFReP - Kali Kedurus Surabaya.xlsx");
  };

  const handleImportPlanExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target?.result, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json<Record<string, any>>(ws);
      const curve = data
        .map((r) => {
          const val = r["Rencana kumulatif (%)"] ?? r.RENCANA_KUMULATIF_PERSEN;
          if (val === undefined || val === null || val === "") return NaN;
          return Number(String(val).replace(",", "."));
        })
        .filter((n) => !isNaN(n));
      if (curve.length > 0) {
        setPlanText(curve.join("\n"));
        saveState((prev) => ({
          ...prev,
          planCurve: curve,
          logs: addLog("mengimpor jadwal rencana (Kurva S) dari Excel", prev),
        }));
        alert("Jadwal rencana berhasil diimpor!");
      } else {
        alert("Kolom 'Rencana kumulatif (%)' pada file Excel masih kosong.");
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleExportAllData = () => {
    const wb = XLSX.utils.book_new();
    const now = new Date();
    const dateStamp = now.toISOString().split("T")[0];
    const exportTimeLabel = new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(now);

    const realizedRpTotal = (overallRealizationPercent / 100) * totalItemsAmount;
    const planAtLatestWeek =
      latestApprovedWeek > 0 && state.planCurve[latestApprovedWeek - 1] !== undefined
        ? state.planCurve[latestApprovedWeek - 1]
        : null;

    const summaryAoa: (string | number | null)[][] = [
      ["KEMENTERIAN PEKERJAAN UMUM - DIREKTORAT JENDERAL SUMBER DAYA AIR"],
      ["BALAI BESAR WILAYAH SUNGAI BRANTAS · SISTEM MONITORING NUFReP"],
      [
        `Dicetak pada: ${exportTimeLabel} WIB oleh ${currentRole} (${currentDisplayName})`,
      ],
      [],
      ["A. IDENTITAS PAKET PEKERJAAN", null],
      ["Nama Paket", state.projectInfo.namaPaket],
      ["Nomor Kontrak", state.projectInfo.nomorKontrak || "-"],
      ["Tanggal Kontrak", state.projectInfo.tanggalKontrak || "-"],
      ["Nilai Kontrak (Rp)", state.projectInfo.nilaiKontrak || 0],
      ["Total Nilai Item Pekerjaan (Rp)", totalItemsAmount],
      ["Kontraktor Pelaksana", state.projectInfo.kontraktorPelaksana || "-"],
      ["Konsultan Supervisi", state.projectInfo.konsultanSupervisi || "-"],
      ["Pejabat Pembuat Komitmen (PPK)", state.projectInfo.ppk || "-"],
      ["Satuan Kerja (Satker)", state.projectInfo.satker || "-"],
      ["Sumber Dana / Tahun Anggaran", state.projectInfo.sumberDana || "-"],
      ["Lokasi Pekerjaan", state.projectInfo.lokasi || "-"],
      ["Tanggal SPMK (Mulai)", state.projectInfo.tanggalSpmk || "-"],
      [
        "Masa Pelaksanaan",
        state.projectInfo.masaPelaksanaan > 0
          ? `${state.projectInfo.masaPelaksanaan} hari kalender`
          : "-",
      ],
      [],
      ["B. REKAPITULASI CAPAIAN PROGRES", null],
      [
        "Minggu Laporan Disetujui Terakhir",
        latestApprovedWeek > 0 ? `Minggu ke-${latestApprovedWeek}` : "Belum ada",
      ],
      ["Realisasi Fisik Kumulatif (%)", Number(overallRealizationPercent.toFixed(2))],
      [
        "Rencana Kumulatif Minggu Berjalan (%)",
        planAtLatestWeek !== null ? Number(planAtLatestWeek.toFixed(2)) : "Belum diisi",
      ],
      [
        "Deviasi Progres (%)",
        planAtLatestWeek !== null
          ? Number((overallRealizationPercent - planAtLatestWeek).toFixed(2))
          : "Belum dapat dihitung",
      ],
      ["Nilai Pekerjaan Terealisasi (Rp)", Math.round(realizedRpTotal)],
      [
        "Sisa Nilai Pekerjaan (Rp)",
        Math.max(0, Math.round(totalItemsAmount - realizedRpTotal)),
      ],
      [
        "Total Kendala Aktif (Belum Selesai)",
        state.issues.filter((i) => i.status !== "Selesai").length,
      ],
    ];

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
    wsSummary["!cols"] = [{ wch: 36 }, { wch: 58 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan_Proyek");

    const segAoa: (string | number | null)[][] = [
      ["REKAPITULASI REALISASI FISIK PER BAGIAN PEKERJAAN"],
      [state.projectInfo.namaPaket],
      [],
      [
        "Kode",
        "Nama Bagian Pekerjaan",
        "Jumlah Item",
        "Nilai (Rp)",
        "Bobot (%)",
        "Realisasi Fisik (%)",
        "Kontribusi Proyek (%)",
        "Kendala Aktif",
        "Status",
      ],
    ];

    segmentStats.forEach((s) => {
      segAoa.push([
        s.code,
        s.name,
        s.itemCount,
        Math.round(s.totalRp),
        Number(s.weight.toFixed(2)),
        Number(s.progress.toFixed(2)),
        Number(s.contribution.toFixed(2)),
        s.openIssues,
        s.statusLabel,
      ]);
    });

    const wsSeg = XLSX.utils.aoa_to_sheet(segAoa);
    wsSeg["!cols"] = [
      { wch: 10 },
      { wch: 44 },
      { wch: 13 },
      { wch: 22 },
      { wch: 12 },
      { wch: 18 },
      { wch: 20 },
      { wch: 14 },
      { wch: 18 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSeg, "Rekap_Pekerjaan");

    const itemsAoa: (string | number | null)[][] = [
      ["DAFTAR ITEM PEKERJAAN SERTA REALISASI VOLUME"],
      [state.projectInfo.namaPaket],
      [],
      [
        "Kode",
        "Uraian Pekerjaan",
        "Satuan",
        "Volume",
        "Harga Satuan (Rp)",
        "Jumlah (Rp)",
        "Vol. Realisasi",
        "Sisa Volume",
        "Progres Item (%)",
      ],
    ];

    for (const seg of SEGMENTS) {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      if (segItems.length === 0) continue;
      itemsAoa.push([
        seg.code,
        seg.name.toUpperCase(),
        null,
        null,
        null,
        null,
        null,
        null,
        null,
      ]);

      for (const it of segItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, latestApprovedWeek, false);
        const sisaVol = Math.max(0, it.volume - cumVol);
        const itemPct =
          it.volume > 0 ? Math.min(100, (cumVol / it.volume) * 100) : 0;
        itemsAoa.push([
          it.code,
          it.description,
          it.unit,
          it.volume,
          it.unitPrice,
          it.volume * it.unitPrice,
          cumVol,
          sisaVol,
          Number(itemPct.toFixed(2)),
        ]);
      }
    }

    const wsItems = XLSX.utils.aoa_to_sheet(itemsAoa);
    wsItems["!cols"] = [
      { wch: 11 },
      { wch: 62 },
      { wch: 10 },
      { wch: 14 },
      { wch: 19 },
      { wch: 21 },
      { wch: 15 },
      { wch: 14 },
      { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsItems, "Item_Pekerjaan");

    const budgetBase =
      state.projectInfo.nilaiKontrak > 0
        ? state.projectInfo.nilaiKontrak
        : totalItemsAmount;

    const terminAoa: (string | number | null)[][] = [
      ["PROYEKSI ANGGARAN & RENCANA PENCAIRAN TERMIN"],
      [state.projectInfo.namaPaket],
      [`Pagu / Nilai Kontrak Acuan: ${formatRupiah(budgetBase)}`],
      [],
      [
        "No",
        "Nama Tahap / Termin",
        "Tanggal Rencana",
        "Jumlah Uang Tahap (Rp)",
        "Akumulasi Cair (Rp)",
        "Porsi Tahap (%)",
        "Akumulasi (%)",
      ],
    ];

    let accTerminRp = 0;
    state.termins.forEach((t, idx) => {
      const amt = Math.max(0, Number(t.cumulativePercent) || 0);
      accTerminRp += amt;
      const pct = budgetBase > 0 ? (amt / budgetBase) * 100 : 0;
      const cumPct = budgetBase > 0 ? (accTerminRp / budgetBase) * 100 : 0;
      terminAoa.push([
        idx + 1,
        t.stageName,
        t.targetDate || "-",
        amt,
        accTerminRp,
        Number(pct.toFixed(2)),
        Number(cumPct.toFixed(2)),
      ]);
    });
    const wsTermin = XLSX.utils.aoa_to_sheet(terminAoa);
    XLSX.utils.book_append_sheet(wb, wsTermin, "Proyeksi_Anggaran");

    const extraAoa: (string | number | null)[][] = [
      ["LAPORAN KENDALA (AGHT) & DATA KURVA S MINGGUAN"],
      [state.projectInfo.namaPaket],
      [],
      ["No", "Tanggal", "Bagian", "Kategori", "Uraian Kendala", "Tindak Lanjut / Status"],
    ];
    state.issues.forEach((iss, idx) => {
      extraAoa.push([
        idx + 1,
        iss.date,
        iss.segmentCode,
        iss.category,
        iss.description,
        `${iss.status} (${iss.followedUpBy})`,
      ]);
    });
    const wsExtra = XLSX.utils.aoa_to_sheet(extraAoa);
    XLSX.utils.book_append_sheet(wb, wsExtra, "Kendala_AGHT");

    saveState((prev) => ({
      ...prev,
      logs: addLog("mengekspor laporan & backup Excel lengkap (5 sheet)", prev),
    }));

    XLSX.writeFile(wb, `Laporan_Monitoring_NUFReP_Kedurus_${dateStamp}.xlsx`);
  };

  const handlePrintOfficialReport = (targetWeekNumber?: number) => {
    const reportWeek =
      typeof targetWeekNumber === "number" ? targetWeekNumber : latestApprovedWeek;

    saveState((prev) => ({
      ...prev,
      logs: addLog(`mencetak laporan progres minggu ke-${reportWeek}`, prev),
    }));

    const effectiveWeekForCalc = reportWeek > 0 ? reportWeek : latestApprovedWeek;
    let totalRealizedRp = 0;
    const computedSegments = SEGMENTS.map((seg) => {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      const segTotalRp = segItems.reduce((s, it) => s + it.volume * it.unitPrice, 0);
      const weight = totalItemsAmount > 0 ? (segTotalRp / totalItemsAmount) * 100 : 0;

      let segRealizedRp = 0;
      for (const it of segItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, effectiveWeekForCalc, true);
        segRealizedRp += Math.min(it.volume, cumVol) * it.unitPrice;
      }
      totalRealizedRp += segRealizedRp;
      const segProgress = segTotalRp > 0 ? (segRealizedRp / segTotalRp) * 100 : 0;
      const contribution = (segProgress * weight) / 100;
      const openIssuesCount = state.issues.filter(
        (iss) => iss.segmentCode === seg.code && iss.status !== "Selesai"
      ).length;

      let statusText: SegmentStatusLabel = "Belum mulai";
      if (effectiveWeekForCalc > 0 || segProgress > 0) {
        statusText = openIssuesCount > 0 ? "Perlu Perhatian" : "Aman";
      }

      return {
        code: seg.code,
        name: seg.name,
        totalRp: segTotalRp,
        weight,
        progress: segProgress,
        contribution,
        statusText,
      };
    });

    const overallRealPct =
      totalItemsAmount > 0 ? (totalRealizedRp / totalItemsAmount) * 100 : 0;
    const planTarget =
      effectiveWeekForCalc > 0 && state.planCurve[effectiveWeekForCalc - 1] !== undefined
        ? state.planCurve[effectiveWeekForCalc - 1]
        : null;
    const devPct = planTarget !== null ? overallRealPct - planTarget : null;

    const openIssues = state.issues.filter((i) => i.status !== "Selesai");
    const printDateStr = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());

    const segmentRowsHtml = computedSegments
      .map(
        (s) => `
        <tr>
          <td style="font-weight:600;">${escapeHtml(s.code)}</td>
          <td>${escapeHtml(s.name)}</td>
          <td style="text-align:right;">${formatPercent(s.weight)}</td>
          <td style="text-align:right;">${formatPercent(s.progress)}</td>
          <td style="text-align:right;">${formatPercent(s.contribution)}</td>
          <td>${escapeHtml(s.statusText)}</td>
        </tr>`
      )
      .join("");

    const printHtml = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>Laporan Progres Minggu ke-${reportWeek}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm 15mm; }
          body { font-family: Arial, sans-serif; color: #1E293B; font-size: 11px; }
          .title { font-size: 15px; font-weight: bold; text-align: center; margin-bottom: 12px; color: #1E1B4B; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #CBD5E1; padding: 6px; font-size: 10px; }
          th { background: #F1F5F9; text-align: left; }
        </style>
      </head>
      <body>
        <div class="title">LAPORAN PROGRES FISIK MINGGUAN — ${escapeHtml(state.projectInfo.namaPaket)}</div>
        <p>Periode: Minggu ke-${reportWeek} &nbsp;|&nbsp; Realisasi: <strong>${formatPercent(overallRealPct)}</strong> &nbsp;|&nbsp; Rencana: <strong>${planTarget !== null ? formatPercent(planTarget) : "—"}</strong> &nbsp;|&nbsp; Deviasi: <strong>${devPct !== null ? `${devPct >= 0 ? "+" : ""}${formatPercent(devPct)}` : "—"}</strong></p>
        <table>
          <thead>
            <tr>
              <th>Kode</th>
              <th>Bagian Pekerjaan</th>
              <th style="text-align:right;">Bobot</th>
              <th style="text-align:right;">Realisasi</th>
              <th style="text-align:right;">Kontribusi</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${segmentRowsHtml}</tbody>
        </table>
        <p style="margin-top:12px;"><strong>Kendala Belum Selesai:</strong> ${openIssues.length} laporan</p>
        <p style="margin-top:20px; font-size:9.5px; color:#64748B;">Dicetak pada ${printDateStr} oleh ${escapeHtml(currentRole)} (${escapeHtml(currentDisplayName)}).</p>
        <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
      </body>
      </html>
    `;

    const printWindow = window.open("", "_blank", "width=950,height=850");
    if (!printWindow) {
      alert("Pop-up diblokir oleh browser. Izinkan pop-up untuk mencetak PDF.");
      return;
    }
    printWindow.document.open();
    printWindow.document.write(printHtml);
    printWindow.document.close();
  };

  const sortedWeeklyReports = useMemo(
    () => [...state.weeklyReports].sort((a, b) => a.week - b.week),
    [state.weeklyReports]
  );

  const activeReport =
    sortedWeeklyReports.find((r) => r.week === selectedWeek) ||
    sortedWeeklyReports[sortedWeeklyReports.length - 1];

  const handleAddWeeklyReport = () => {
    const maxWeek = sortedWeeklyReports.reduce(
      (max, r) => Math.max(max, r.week),
      0
    );
    const nextWeekNum = maxWeek + 1;
    const nextReport: WeeklyReport = {
      week: nextWeekNum,
      status: "Draft",
      volumes: {},
    };

    saveState((prev) => {
      if (prev.weeklyReports.some((r) => r.week === nextWeekNum)) {
        return prev;
      }
      return {
        ...prev,
        weeklyReports: [...prev.weeklyReports, nextReport].sort(
          (a, b) => a.week - b.week
        ),
        logs: addLog(`menambahkan laporan mingguan ke-${nextWeekNum}`, prev),
      };
    });

    setSelectedWeek(nextWeekNum);
    setInspectSegment(null);
  };

  const handleReportTransition = (
    nextStatus: "Draft" | "Diajukan" | "Diperiksa" | "Disetujui"
  ) => {
    saveState((prev) => {
      const updatedReports = prev.weeklyReports.map((r) =>
        r.week === activeReport.week ? { ...r, status: nextStatus } : r
      );
      let nextHpsLocked = prev.hpsLocked;
      if (nextStatus === "Disetujui") {
        nextHpsLocked = true;
        const nextWeekNum = activeReport.week + 1;
        if (!updatedReports.some((r) => r.week === nextWeekNum)) {
          const nextReport: WeeklyReport = {
            week: nextWeekNum,
            status: "Draft",
            volumes: {},
          };
          updatedReports.push(nextReport);
        }
      }
      return {
        ...prev,
        hpsLocked: nextHpsLocked,
        weeklyReports: updatedReports.sort((a, b) => a.week - b.week),
        logs: addLog(
          `mengubah status laporan minggu ke-${activeReport.week} menjadi ${nextStatus}`,
          prev
        ),
      };
    });
  };

  const handleUpdateWeeklyVolume = (itemId: string, val: number) => {
    saveState((prev) => ({
      ...prev,
      weeklyReports: prev.weeklyReports.map((r) =>
        r.week === activeReport.week
          ? { ...r, volumes: { ...r.volumes, [itemId]: val } }
          : r
      ),
    }));
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-slate-700 text-sm">
        Memeriksa sesi autentikasi...
      </div>
    );
  }

  if (!sessionEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-indigo-50/50 to-slate-200 p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-white p-6 text-slate-800 border-b-4 border-[#4338CA]">
            <div className="flex items-center gap-3">
              <PuLogoIcon className="w-11 h-11" />
              <div>
                <div className="font-bold text-lg leading-tight text-slate-900">
                  Monitoring NUFReP
                </div>
                <div className="text-xs text-slate-500">
                  Pengendali Banjir Kali Kedurus Di Kota Surabaya
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <h1 className="text-base font-bold text-slate-800">
                Masuk ke Sistem Pengendalian
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Masukkan username dan kata sandi akun proyek Anda.
              </p>
            </div>

            {loginError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">
                {loginError}
              </div>
            )}

            <div className="space-y-1 text-xs">
              <label className="font-semibold text-slate-700">Username</label>
              <input
                type="text"
                required
                placeholder="operator"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:outline-none focus:border-[#4338CA]"
              />
            </div>

            <div className="space-y-1 text-xs">
              <label className="font-semibold text-slate-700">Kata Sandi</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:outline-none focus:border-[#4338CA]"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-[#4338CA] hover:bg-indigo-800 text-white font-bold text-xs py-3 rounded-lg transition flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-indigo-200" />
              {loginLoading ? "Memverifikasi akun..." : "Masuk Sistem"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-slate-600 text-sm">
        Menghubungkan ke database proyek...
      </div>
    );
  }

  const nowHour = new Date().getHours();
  const greetingText =
    nowHour < 11
      ? "Selamat pagi"
      : nowHour < 15
      ? "Selamat siang"
      : nowHour < 19
      ? "Selamat sore"
      : "Selamat malam";

  const todayFormatted = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const currentPlanTarget =
    latestApprovedWeek > 0 && state.planCurve[latestApprovedWeek - 1] !== undefined
      ? state.planCurve[latestApprovedWeek - 1]
      : null;

  const deviationPercent =
    currentPlanTarget !== null ? overallRealizationPercent - currentPlanTarget : null;

  const openIssues = state.issues.filter((i) => i.status !== "Selesai");
  const issueCategoryBreakdown = (
    ["Ancaman", "Gangguan", "Hambatan", "Tantangan"] as const
  )
    .map((cat) => {
      const count = openIssues.filter((i) => i.category === cat).length;
      return count > 0 ? `${count} ${cat}` : null;
    })
    .filter(Boolean)
    .join(" · ");

  const reportSteps = ["Draft", "Diajukan", "Diperiksa", "Disetujui"] as const;
  const activeStepIdx = reportSteps.indexOf(activeReport.status);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC]">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-white text-slate-800 border-r border-slate-200 flex flex-col shrink-0 no-print">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <PuLogoIcon className="w-10 h-10" />
            <div>
              <div className="font-bold text-lg leading-tight tracking-tight text-slate-900">
                Monitoring
              </div>
              <div className="font-bold text-lg leading-tight text-[#4338CA]">
                NUFReP
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="font-semibold text-sm text-slate-800">
              {currentDisplayName}
            </div>
            <div className="text-xs text-slate-500">{currentRole}</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto text-sm">
          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Menu umum
            </div>
            <div className="space-y-1">
              <SidebarBtn
                active={activeTab === "dashboard"}
                onClick={() => setActiveTab("dashboard")}
                icon={<LayoutDashboard className="w-4 h-4" />}
                label="Dashboard"
              />
              <SidebarBtn
                active={activeTab === "kendala"}
                onClick={() => setActiveTab("kendala")}
                icon={<AlertTriangle className="w-4 h-4" />}
                label="Laporan kendala"
              />
            </div>
          </div>

          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Operasional
            </div>
            <div className="space-y-1">
              <SidebarBtn
                active={activeTab === "mingguan"}
                onClick={() => setActiveTab("mingguan")}
                icon={<ClipboardCheck className="w-4 h-4" />}
                label="Progres mingguan"
              />
              <SidebarBtn
                active={activeTab === "fisik"}
                onClick={() => setActiveTab("fisik")}
                icon={<BarChart3 className="w-4 h-4" />}
                label="Realisasi fisik"
              />
              <SidebarBtn
                active={activeTab === "anggaran"}
                onClick={() => setActiveTab("anggaran")}
                icon={<Wallet className="w-4 h-4" />}
                label="Proyeksi anggaran"
              />
              <SidebarBtn
                active={activeTab === "rekap"}
                onClick={() => setActiveTab("rekap")}
                icon={<History className="w-4 h-4" />}
                label="Rekapitulasi & Log aktivitas"
              />
            </div>
          </div>

          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Data utama
            </div>
            <div className="space-y-1">
              <SidebarBtn
                active={activeTab === "pengguna"}
                onClick={() => setActiveTab("pengguna")}
                icon={<Users className="w-4 h-4" />}
                label="Daftar pengguna"
              />
              <SidebarBtn
                active={activeTab === "database"}
                onClick={() => setActiveTab("database")}
                icon={<Database className="w-4 h-4" />}
                label="Database proyek"
              />
            </div>
          </div>

          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Pengaturan umum
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white text-slate-800 px-4 py-3 flex flex-wrap items-center gap-2.5 border-b border-slate-200 no-print">
          <span className="text-xs font-semibold text-slate-500 mr-1">Filter</span>
          <select className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-medium rounded-lg px-3 py-2 max-w-[220px] truncate">
            <option>{state.projectInfo.namaPaket}</option>
          </select>

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari pekerjaan"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-[#4338CA]"
            />
          </div>

          <select
            value={selectedSegment}
            onChange={(e) => setSelectedSegment(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-lg px-3 py-2"
          >
            <option value="ALL">Semua bagian</option>
            {SEGMENTS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-lg px-3 py-2"
          >
            <option value="ALL">Semua status</option>
            <option value="Belum mulai">Belum mulai</option>
            <option value="Aman">Aman</option>
            <option value="Perlu Perhatian">Perlu Perhatian</option>
            <option value="Terlambat">Terlambat</option>
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-lg px-3 py-2"
          >
            <option value="2026-2027">2026–2027</option>
            <option value="2026">2026</option>
          </select>

          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedSegment("ALL");
              setSelectedStatus("ALL");
            }}
            className="bg-[#4338CA] hover:bg-indigo-800 text-white font-bold text-xs px-4 py-2 rounded-lg transition"
          >
            Reset
          </button>
        </header>

        <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs text-slate-500">
              <span className="underline text-[#4338CA]">Monitoring NUFReP</span> /{" "}
              <span className="font-medium text-slate-700">
                {getBreadcrumbLabel(activeTab)}
              </span>
            </div>
            <div
              className={`flex items-center gap-1.5 mt-1 text-xs font-medium ${
                isConnected ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full inline-block ${
                  isConnected ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              {isConnected ? "Tersambung (Supabase Cloud)" : "Koneksi terputus"}
            </div>
          </div>

          <button
            onClick={handleExportAllData}
            className="no-print bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 rounded-lg shadow-sm flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Ekspor data
          </button>
        </div>

        <main className="p-6 pt-2 space-y-5 flex-1">
          {activeTab === "dashboard" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                    {greetingText}, {currentDisplayName}
                  </h1>
                  <div className="inline-flex items-center gap-1.5 mt-1.5 bg-slate-200/70 text-slate-700 text-xs font-medium px-2.5 py-1 rounded-full">
                    <span>{currentRole}</span>
                    <span>·</span>
                    <span>{todayFormatted}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 no-print">
                  <button
                    onClick={() => setActiveTab("mingguan")}
                    className="bg-[#4338CA] hover:bg-indigo-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm flex items-center gap-1.5 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Progres Mingguan
                  </button>
                  <button
                    onClick={() => setActiveTab("database")}
                    className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm flex items-center gap-1.5 transition"
                  >
                    <Database className="w-3.5 h-3.5" /> Database Proyek
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4">
                  <ProgressDonut percent={overallRealizationPercent} />
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      Realisasi Fisik
                    </div>
                    <div className="text-2xl font-bold text-slate-900 mt-0.5">
                      {formatPercent(overallRealizationPercent)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {latestApprovedWeek > 0
                        ? `Minggu ke-${latestApprovedWeek} disetujui (M${latestApprovedWeek})`
                        : `Belum ada laporan disetujui`}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 border border-slate-200 flex flex-col justify-center">
                  <div className="text-xs font-medium text-slate-500">
                    Deviasi vs Rencana
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-2xl font-bold text-slate-900">
                      {deviationPercent !== null
                        ? `${deviationPercent >= 0 ? "+" : ""}${formatPercent(
                            deviationPercent
                          )}`
                        : "—"}
                    </span>
                    {deviationPercent !== null && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          deviationPercent >= 0
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {deviationPercent >= 0 ? "Sesuai Jadwal" : "Perlu Percepatan"}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {currentPlanTarget !== null
                      ? `Target rencana: ${formatPercent(currentPlanTarget)}`
                      : "Jadwal rencana belum diisi di Database proyek"}
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab("kendala")}
                  className="bg-white rounded-xl p-5 border border-slate-200 flex flex-col justify-center cursor-pointer hover:border-[#4338CA]/40 transition"
                >
                  <div className="text-xs font-medium text-slate-500">
                    Kendala Aktif
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-bold text-slate-900">
                      {openIssues.length} aktif
                    </span>
                    {openIssues.length > 0 ? (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        Perlu Perhatian
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Aman
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {openIssues.length > 0
                      ? issueCategoryBreakdown
                      : "Tidak ada kendala lapangan terbuka"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 bg-white rounded-xl p-5 border border-slate-200">
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                    <h3 className="font-bold text-slate-900 text-sm">
                      Kurva S Proyek
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 border-t-2 border-dashed border-blue-600 inline-block" />
                        Rencana Kumulatif
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 border-t-2 border-[#4338CA] inline-block" />
                        Realisasi Fisik ({formatPercent(overallRealizationPercent)})
                      </span>
                    </div>
                  </div>
                  <CurveChart
                    planCurve={state.planCurve}
                    actualPoints={actualCurvePoints}
                    terminPoints={[]}
                  />
                  <p className="text-[11px] text-slate-500 mt-2">
                    {state.planCurve.length === 0
                      ? "Garis rencana belum tampil karena jadwal rencana belum diisi di Database proyek. "
                      : ""}
                    Realisasi bertambah satu titik setiap laporan mingguan disetujui PPK.
                  </p>
                </div>

                <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-200 flex flex-col justify-between">
                  <div className="space-y-5">
                    <h3 className="font-bold text-slate-900 text-sm">
                      Ringkasan Pekerjaan & Laporan
                    </h3>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-2">
                        Status Pekerjaan
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                          Aman:{" "}
                          {segmentStats.filter((s) => s.statusLabel === "Aman").length}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                          Perlu Perhatian:{" "}
                          {
                            segmentStats.filter(
                              (s) => s.statusLabel === "Perlu Perhatian"
                            ).length
                          }
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                          Terlambat:{" "}
                          {
                            segmentStats.filter((s) => s.statusLabel === "Terlambat")
                              .length
                          }
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                          Belum mulai:{" "}
                          {
                            segmentStats.filter((s) => s.statusLabel === "Belum mulai")
                              .length
                          }
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-3">
                        <span>Alur Laporan Mingguan</span>
                        <span className="text-[11px] font-normal text-slate-500">
                          Minggu ke-{activeReport.week}
                        </span>
                      </div>
                      <div className="relative flex items-center justify-between">
                        <div className="absolute left-3 right-3 top-3 h-0.5 bg-slate-200" />
                        <div
                          className="absolute left-3 top-3 h-0.5 bg-[#4338CA] transition-all"
                          style={{
                            width: `${(activeStepIdx / (reportSteps.length - 1)) * 88}%`,
                          }}
                        />
                        {reportSteps.map((step, idx) => {
                          const done = idx < activeStepIdx;
                          const curr = idx === activeStepIdx;
                          return (
                            <div
                              key={step}
                              className="relative z-10 flex flex-col items-center gap-1.5"
                            >
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 ${
                                  done
                                    ? "bg-[#4338CA] border-[#4338CA] text-white"
                                    : curr
                                    ? "bg-white border-[#4338CA] text-[#4338CA]"
                                    : "bg-white border-slate-300 text-slate-400"
                                }`}
                              >
                                {done ? <Check className="w-3 h-3" /> : idx + 1}
                              </div>
                              <span
                                className={`text-[10px] font-medium ${
                                  curr ? "text-[#4338CA] font-bold" : "text-slate-500"
                                }`}
                              >
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveTab("mingguan")}
                    className="w-full mt-6 bg-[#4338CA] hover:bg-indigo-800 text-white font-semibold text-xs py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition"
                  >
                    Buka Progres Mingguan <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl p-5 border border-slate-200">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                  <h3 className="font-bold text-slate-900 text-sm">
                    Realisasi per Bagian Pekerjaan
                  </h3>
                  <button
                    onClick={() => setActiveTab("fisik")}
                    className="text-xs font-medium text-[#4338CA] hover:underline"
                  >
                    Lihat rincian →
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {filteredSegmentStats.map((seg) => {
                    const statusPillCls =
                      seg.statusLabel === "Aman"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : seg.statusLabel === "Perlu Perhatian"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : seg.statusLabel === "Terlambat"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-slate-100 text-slate-600 border-slate-200";

                    return (
                      <div
                        key={seg.code}
                        className="py-3 grid grid-cols-12 items-center gap-3 text-xs"
                      >
                        <div className="col-span-6 sm:col-span-5 flex items-center gap-2.5 min-w-0">
                          <span className="shrink-0 font-mono text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                            {seg.code}
                          </span>
                          <span className="font-medium text-slate-800 truncate">
                            {seg.name}
                          </span>
                        </div>
                        <div className="col-span-3 sm:col-span-4 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#4338CA] h-full rounded-full transition-all"
                            style={{ width: `${Math.min(100, seg.progress)}%` }}
                          />
                        </div>
                        <div className="col-span-3 sm:col-span-1 text-right font-semibold text-slate-700">
                          {formatPercent(seg.progress)}
                        </div>
                        <div className="hidden sm:flex sm:col-span-2 justify-end">
                          <span
                            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${statusPillCls}`}
                          >
                            {seg.statusLabel}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === "kendala" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Laporan kendala</h2>
                  <p className="text-xs text-slate-500">
                    Kategori AGHT: Ancaman, Gangguan, Hambatan, Tantangan.
                  </p>
                </div>
                <div className="flex gap-2">
                  {state.issues.length > 0 && (
                    <button
                      onClick={() => {
                        if (!confirm("Hapus semua laporan kendala?")) return;
                        saveState((prev) => ({
                          ...prev,
                          issues: [],
                          logs: addLog("menghapus semua laporan kendala", prev),
                        }));
                        setEditingIssueId(null);
                      }}
                      className="border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold text-xs px-3 py-2 rounded-lg flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus Semua
                    </button>
                  )}
                  <button
                    onClick={() => setShowIssueForm(!showIssueForm)}
                    className="bg-[#4338CA] hover:bg-indigo-800 text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Tambah Laporan AGHT
                  </button>
                </div>
              </div>

              {showIssueForm && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">Bagian Pekerjaan</label>
                    <select
                      value={newIssue.segmentCode}
                      onChange={(e) =>
                        setNewIssue({ ...newIssue, segmentCode: e.target.value })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    >
                      {SEGMENTS.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.code} - {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Kategori AGHT</label>
                    <select
                      value={newIssue.category}
                      onChange={(e) =>
                        setNewIssue({
                          ...newIssue,
                          category: e.target.value as IssueReport["category"],
                        })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    >
                      <option value="Ancaman">Ancaman</option>
                      <option value="Gangguan">Gangguan</option>
                      <option value="Hambatan">Hambatan</option>
                      <option value="Tantangan">Tantangan</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-semibold mb-1">
                      Uraian Kendala di Lapangan
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Misal: Utilitas pipa PDAM melintang di trase Kali Kedurus..."
                        value={newIssue.description}
                        onChange={(e) =>
                          setNewIssue({ ...newIssue, description: e.target.value })
                        }
                        className="flex-1 bg-white border border-slate-300 rounded-lg p-2"
                      />
                      <button
                        onClick={() => {
                          if (!newIssue.description.trim()) return;
                          const created: IssueReport = {
                            id: `iss-${Date.now()}`,
                            date: new Date().toLocaleDateString("id-ID"),
                            segmentCode: newIssue.segmentCode,
                            itemCode: newIssue.itemCode || "-",
                            category: newIssue.category,
                            description: newIssue.description,
                            followedUpBy: "-",
                            status: "Belum ditindaklanjuti",
                          };
                          saveState((prev) => ({
                            ...prev,
                            issues: [created, ...prev.issues],
                            logs: addLog(
                              `melaporkan kendala (${created.category}) pada bagian ${created.segmentCode}`,
                              prev
                            ),
                          }));
                          setNewIssue({ ...newIssue, description: "" });
                          setShowIssueForm(false);
                        }}
                        className="bg-[#4338CA] text-white font-semibold px-4 rounded-lg"
                      >
                        Simpan
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="p-3">Tanggal</th>
                      <th className="p-3">Bagian</th>
                      <th className="p-3">Laporan AGHT</th>
                      <th className="p-3">Ditindaklanjuti Oleh</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.issues.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-4 text-slate-500">
                          Belum ada laporan kendala.
                        </td>
                      </tr>
                    ) : (
                      state.issues.map((iss) => {
                        const isEditing = editingIssueId === iss.id;
                        return (
                          <tr key={iss.id} className="border-b border-slate-100">
                            <td className="p-3">{iss.date}</td>
                            <td className="p-3 font-semibold">
                              {isEditing ? (
                                <select
                                  value={editIssueDraft.segmentCode}
                                  onChange={(e) =>
                                    setEditIssueDraft({
                                      ...editIssueDraft,
                                      segmentCode: e.target.value,
                                    })
                                  }
                                  className="border border-slate-300 rounded px-2 py-1 bg-white"
                                >
                                  {SEGMENTS.map((s) => (
                                    <option key={s.code} value={s.code}>
                                      {s.code}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                iss.segmentCode
                              )}
                            </td>
                            <td className="p-3">
                              {isEditing ? (
                                <div className="flex gap-2">
                                  <select
                                    value={editIssueDraft.category}
                                    onChange={(e) =>
                                      setEditIssueDraft({
                                        ...editIssueDraft,
                                        category: e.target.value as IssueReport["category"],
                                      })
                                    }
                                    className="border border-slate-300 rounded px-2 py-1 bg-white"
                                  >
                                    <option value="Ancaman">Ancaman</option>
                                    <option value="Gangguan">Gangguan</option>
                                    <option value="Hambatan">Hambatan</option>
                                    <option value="Tantangan">Tantangan</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={editIssueDraft.description}
                                    onChange={(e) =>
                                      setEditIssueDraft({
                                        ...editIssueDraft,
                                        description: e.target.value,
                                      })
                                    }
                                    className="flex-1 border border-slate-300 rounded px-2 py-1 bg-white"
                                  />
                                </div>
                              ) : (
                                <>
                                  <span className="font-bold text-[#4338CA]">
                                    [{iss.category}]
                                  </span>{" "}
                                  {iss.description}
                                </>
                              )}
                            </td>
                            <td className="p-3">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editIssueDraft.followedUpBy}
                                  onChange={(e) =>
                                    setEditIssueDraft({
                                      ...editIssueDraft,
                                      followedUpBy: e.target.value,
                                    })
                                  }
                                  className="w-28 border border-slate-300 rounded px-2 py-1 bg-white"
                                />
                              ) : (
                                iss.followedUpBy
                              )}
                            </td>
                            <td className="p-3">
                              {isEditing ? (
                                <select
                                  value={editIssueDraft.status}
                                  onChange={(e) =>
                                    setEditIssueDraft({
                                      ...editIssueDraft,
                                      status: e.target.value as IssueReport["status"],
                                    })
                                  }
                                  className="border border-slate-300 rounded px-2 py-1 bg-white"
                                >
                                  <option value="Belum ditindaklanjuti">
                                    Belum ditindaklanjuti
                                  </option>
                                  <option value="Sedang ditindaklanjuti">
                                    Sedang ditindaklanjuti
                                  </option>
                                  <option value="Selesai">Selesai</option>
                                </select>
                              ) : (
                                <select
                                  value={iss.status}
                                  onChange={(e) => {
                                    const st = e.target.value as IssueReport["status"];
                                    saveState((prev) => ({
                                      ...prev,
                                      issues: prev.issues.map((x) =>
                                        x.id === iss.id
                                          ? { ...x, status: st, followedUpBy: currentRole }
                                          : x
                                      ),
                                      logs: addLog(
                                        `mengubah status kendala bagian ${iss.segmentCode} menjadi ${st}`,
                                        prev
                                      ),
                                    }));
                                  }}
                                  className="border border-slate-300 rounded px-2 py-1 bg-white"
                                >
                                  <option value="Belum ditindaklanjuti">
                                    Belum ditindaklanjuti
                                  </option>
                                  <option value="Sedang ditindaklanjuti">
                                    Sedang ditindaklanjuti
                                  </option>
                                  <option value="Selesai">Selesai</option>
                                </select>
                              )}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap">
                              {isEditing ? (
                                <div className="inline-flex gap-1.5">
                                  <button
                                    onClick={() => {
                                      if (!editIssueDraft.description.trim()) return;
                                      saveState((prev) => ({
                                        ...prev,
                                        issues: prev.issues.map((x) =>
                                          x.id === iss.id
                                            ? {
                                                ...x,
                                                segmentCode: editIssueDraft.segmentCode,
                                                category: editIssueDraft.category,
                                                description: editIssueDraft.description.trim(),
                                                followedUpBy:
                                                  editIssueDraft.followedUpBy.trim() || "-",
                                                status: editIssueDraft.status,
                                              }
                                            : x
                                        ),
                                        logs: addLog(
                                          `mengedit laporan kendala bagian ${editIssueDraft.segmentCode}`,
                                          prev
                                        ),
                                      }));
                                      setEditingIssueId(null);
                                    }}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded font-semibold inline-flex items-center gap-1"
                                  >
                                    <Save className="w-3 h-3" /> Simpan
                                  </button>
                                  <button
                                    onClick={() => setEditingIssueId(null)}
                                    className="border border-slate-200 hover:bg-slate-50 px-2 py-1 rounded font-medium inline-flex items-center gap-1"
                                  >
                                    <X className="w-3 h-3" /> Batal
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex gap-1.5">
                                  <button
                                    onClick={() => {
                                      setEditingIssueId(iss.id);
                                      setEditIssueDraft({
                                        segmentCode: iss.segmentCode,
                                        category: iss.category,
                                        description: iss.description,
                                        followedUpBy: iss.followedUpBy,
                                        status: iss.status,
                                      });
                                    }}
                                    className="border border-slate-200 hover:bg-slate-50 text-slate-700 px-2.5 py-1 rounded font-medium inline-flex items-center gap-1"
                                  >
                                    <Edit3 className="w-3 h-3" /> Edit
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (!confirm("Hapus laporan kendala ini?")) return;
                                      saveState((prev) => ({
                                        ...prev,
                                        issues: prev.issues.filter((x) => x.id !== iss.id),
                                        logs: addLog(
                                          `menghapus laporan kendala pada bagian ${iss.segmentCode}`,
                                          prev
                                        ),
                                      }));
                                    }}
                                    className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-2.5 py-1 rounded font-medium inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Hapus
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "mingguan" && (() => {
            const canEditWeeklyDraft =
              (currentRole === "Kontraktor" || currentRole === "Admin Sistem") &&
              activeReport.status === "Draft";
            const canAddWeek =
              currentRole === "Kontraktor" ||
              currentRole === "Admin Sistem" ||
              currentRole === "PPK";

            return (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-800">
                      Laporan mingguan ke-{activeReport.week}
                    </h2>
                    <select
                      value={selectedWeek}
                      onChange={(e) => {
                        setSelectedWeek(Number(e.target.value));
                        setInspectSegment(null);
                      }}
                      className="border border-slate-300 rounded-lg px-2.5 py-1 text-xs bg-white"
                    >
                      {sortedWeeklyReports.map((r) => (
                        <option key={r.week} value={r.week}>
                          Minggu ke-{r.week} ({r.status})
                        </option>
                      ))}
                    </select>
                    {canAddWeek && (
                      <button
                        onClick={handleAddWeeklyReport}
                        className="no-print bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-[#4338CA] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah minggu
                      </button>
                    )}
                    {canEditWeeklyDraft && state.weeklyReports.length > 1 && (
                      <button
                        onClick={() => {
                          if (!confirm(`Hapus laporan minggu ke-${activeReport.week}?`))
                            return;
                          const remaining = state.weeklyReports.filter(
                            (r) => r.week !== activeReport.week
                          );
                          const fallbackWeek = remaining[remaining.length - 1]?.week || 1;
                          saveState((prev) => ({
                            ...prev,
                            weeklyReports: remaining,
                            logs: addLog(
                              `menghapus laporan mingguan ke-${activeReport.week}`,
                              prev
                            ),
                          }));
                          setSelectedWeek(fallbackWeek);
                        }}
                        className="no-print border border-rose-200 hover:bg-rose-50 text-rose-600 px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus minggu
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => handlePrintOfficialReport(activeReport.week)}
                    className="no-print border border-slate-200 hover:bg-slate-50 px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" /> Cetak / PDF
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5 text-xs">
                    {(["Draft", "Diajukan", "Diperiksa", "Disetujui"] as const).map(
                      (st) => (
                        <span
                          key={st}
                          className={`px-3 py-1.5 rounded-lg font-semibold ${
                            activeReport.status === st
                              ? "bg-[#4338CA] text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {st}
                        </span>
                      )
                    )}
                  </div>

                  <div className="flex gap-2 text-xs no-print">
                    {(currentRole === "Kontraktor" || currentRole === "Admin Sistem") &&
                      activeReport.status === "Draft" && (
                        <button
                          onClick={() => handleReportTransition("Diajukan")}
                          className="bg-[#4338CA] hover:bg-indigo-800 text-white font-bold px-4 py-2 rounded-lg"
                        >
                          Ajukan ke Konsultan Supervisi →
                        </button>
                      )}
                    {(currentRole === "Konsultan Supervisi" ||
                      currentRole === "Admin Sistem") &&
                      activeReport.status === "Diajukan" && (
                        <button
                          onClick={() => handleReportTransition("Diperiksa")}
                          className="bg-sky-600 text-white font-bold px-4 py-2 rounded-lg"
                        >
                          Selesai Diperiksa (Teruskan ke PPK) →
                        </button>
                      )}
                    {(currentRole === "PPK" || currentRole === "Admin Sistem") &&
                      activeReport.status === "Diperiksa" && (
                        <button
                          onClick={() => handleReportTransition("Disetujui")}
                          className="bg-emerald-600 text-white font-bold px-4 py-2 rounded-lg"
                        >
                          ✓ Setujui Laporan Minggu ke-{activeReport.week}
                        </button>
                      )}
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Anda masuk sebagai <strong>{currentRole}</strong>. Isian volume minggu ini dapat diubah saat status <strong>Draft</strong>. Klik <strong>Buka &amp; isi item</strong> pada bagian pekerjaan yang ingin dilaporkan.
                </p>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3">Kode</th>
                        <th className="p-3">Bagian Pekerjaan</th>
                        <th className="p-3 text-right">Progres s.d. Minggu Lalu</th>
                        <th className="p-3 text-center">Item Diisi</th>
                        <th className="p-3 text-right">Tambahan Minggu Ini</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SEGMENTS.map((seg) => {
                        const segItems = state.hpsItems.filter(
                          (it) => it.segmentCode === seg.code
                        );
                        const segTotalRp = segItems.reduce(
                          (s, it) => s + it.volume * it.unitPrice,
                          0
                        );

                        let prevRp = 0;
                        let thisWeekRp = 0;
                        let inputCount = 0;

                        for (const it of segItems) {
                          const prevVol = getCumulativeVolumeForItem(
                            it.id,
                            activeReport.week - 1,
                            false
                          );
                          const currVol = activeReport.volumes[it.id] || 0;
                          if (currVol > 0) inputCount++;
                          prevRp += Math.min(it.volume, prevVol) * it.unitPrice;
                          thisWeekRp += currVol * it.unitPrice;
                        }

                        const prevPct = segTotalRp > 0 ? (prevRp / segTotalRp) * 100 : 0;
                        const addPct = segTotalRp > 0 ? (thisWeekRp / segTotalRp) * 100 : 0;

                        const searchedSegItems = segItems.filter(
                          (it) =>
                            !weeklyItemSearch.trim() ||
                            it.code
                              .toLowerCase()
                              .includes(weeklyItemSearch.toLowerCase()) ||
                            it.description
                              .toLowerCase()
                              .includes(weeklyItemSearch.toLowerCase())
                        );

                        return (
                          <React.Fragment key={seg.code}>
                            <tr className="border-b border-slate-100 hover:bg-slate-50/70">
                              <td className="p-3 font-semibold text-slate-600">
                                {seg.code}
                              </td>
                              <td className="p-3 font-medium text-slate-800">
                                {seg.name}
                              </td>
                              <td className="p-3 text-right">{formatPercent(prevPct)}</td>
                              <td className="p-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                    inputCount > 0
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  {inputCount}/{segItems.length}
                                </span>
                              </td>
                              <td className="p-3 text-right text-emerald-600 font-medium">
                                +{formatPercent(addPct)}
                              </td>
                              <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  onClick={() => {
                                    if (inspectSegment === seg.code) {
                                      setInspectSegment(null);
                                    } else {
                                      setInspectSegment(seg.code);
                                      setWeeklyItemSearch("");
                                    }
                                  }}
                                  className="border border-slate-200 hover:bg-white px-2.5 py-1 rounded-lg font-medium inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  {inspectSegment === seg.code
                                    ? "Tutup item"
                                    : "Buka & isi item"}
                                </button>
                                {canEditWeeklyDraft && inputCount > 0 && (
                                  <button
                                    onClick={() => {
                                      if (
                                        !confirm(
                                          `Hapus/kosongkan volume minggu ini pada bagian ${seg.code}?`
                                        )
                                      )
                                        return;
                                      saveState((prev) => ({
                                        ...prev,
                                        weeklyReports: prev.weeklyReports.map((r) => {
                                          if (r.week !== activeReport.week) return r;
                                          const nextVols = { ...r.volumes };
                                          for (const it of segItems) {
                                            delete nextVols[it.id];
                                          }
                                          return { ...r, volumes: nextVols };
                                        }),
                                        logs: addLog(
                                          `mengosongkan isian volume minggu ke-${activeReport.week} bagian ${seg.code}`,
                                          prev
                                        ),
                                      }));
                                    }}
                                    className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-2 py-1 rounded-lg font-medium inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Hapus
                                  </button>
                                )}
                              </td>
                            </tr>

                            {inspectSegment === seg.code && (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="bg-slate-50 p-4 border-b border-slate-200 space-y-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="text-xs font-bold text-slate-700">
                                      Daftar Item {seg.code} · {seg.name} (
                                      {searchedSegItems.length} item)
                                    </div>
                                    <div className="relative w-full sm:w-72">
                                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                                      <input
                                        type="text"
                                        placeholder="Cari kode atau uraian item..."
                                        value={weeklyItemSearch}
                                        onChange={(e) =>
                                          setWeeklyItemSearch(e.target.value)
                                        }
                                        className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#4338CA]"
                                      />
                                    </div>
                                  </div>

                                  <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                                    <table className="w-full text-xs">
                                      <thead className="bg-slate-100 text-slate-600">
                                        <tr>
                                          <th className="p-2.5">Kode</th>
                                          <th className="p-2.5">Uraian Pekerjaan</th>
                                          <th className="p-2.5">Sat</th>
                                          <th className="p-2.5 text-right">Volume</th>
                                          <th className="p-2.5 text-right">s.d. Lalu</th>
                                          <th className="p-2.5 text-right">Sisa Volume</th>
                                          <th className="p-2.5 text-right">
                                            Volume Minggu Ini
                                          </th>
                                          {canEditWeeklyDraft && (
                                            <th className="p-2.5 text-center">Aksi</th>
                                          )}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {searchedSegItems.length === 0 ? (
                                          <tr>
                                            <td
                                              colSpan={canEditWeeklyDraft ? 8 : 7}
                                              className="p-4 text-center text-slate-500"
                                            >
                                              Tidak ada item yang cocok dengan pencarian.
                                            </td>
                                          </tr>
                                        ) : (
                                          searchedSegItems.map((it) => {
                                            const prevVol = getCumulativeVolumeForItem(
                                              it.id,
                                              activeReport.week - 1,
                                              false
                                            );
                                            const sisaVol = Math.max(0, it.volume - prevVol);
                                            const currVal = activeReport.volumes[it.id] || 0;
                                            const isExceeding =
                                              it.volume > 0 && currVal > sisaVol;
                                            return (
                                              <tr
                                                key={it.id}
                                                className={`border-t border-slate-100 ${
                                                  isExceeding ? "bg-amber-50/60" : ""
                                                }`}
                                              >
                                                <td className="p-2.5 font-mono font-medium">
                                                  {it.code}
                                                </td>
                                                <td className="p-2.5">{it.description}</td>
                                                <td className="p-2.5">{it.unit}</td>
                                                <td className="p-2.5 text-right">
                                                  {formatNumber(it.volume)}
                                                </td>
                                                <td className="p-2.5 text-right">
                                                  {formatNumber(prevVol)}
                                                </td>
                                                <td className="p-2.5 text-right font-semibold text-slate-700">
                                                  {formatNumber(sisaVol)}
                                                </td>
                                                <td className="p-2.5 text-right">
                                                  {canEditWeeklyDraft ? (
                                                    <div className="inline-flex flex-col items-end">
                                                      <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        placeholder="0"
                                                        value={
                                                          activeReport.volumes[it.id] || ""
                                                        }
                                                        onChange={(e) =>
                                                          handleUpdateWeeklyVolume(
                                                            it.id,
                                                            Number(e.target.value) || 0
                                                          )
                                                        }
                                                        className={`w-24 border rounded px-2 py-1 text-right focus:outline-none ${
                                                          isExceeding
                                                            ? "border-amber-400 bg-white focus:border-amber-600"
                                                            : "border-slate-300 focus:border-[#4338CA]"
                                                        }`}
                                                      />
                                                      {isExceeding && (
                                                        <span className="text-[10px] text-amber-700 mt-0.5">
                                                          Melebihi sisa
                                                        </span>
                                                      )}
                                                    </div>
                                                  ) : (
                                                    <span className="text-slate-700 font-medium">
                                                      {formatNumber(currVal)}
                                                    </span>
                                                  )}
                                                </td>
                                                {canEditWeeklyDraft && (
                                                  <td className="p-2.5 text-center">
                                                    {currVal > 0 && (
                                                      <button
                                                        onClick={() =>
                                                          handleUpdateWeeklyVolume(it.id, 0)
                                                        }
                                                        className="text-rose-600 hover:bg-rose-50 border border-rose-200 px-2 py-0.5 rounded font-medium inline-flex items-center gap-1"
                                                      >
                                                        <Trash2 className="w-3 h-3" /> Hapus
                                                      </button>
                                                    )}
                                                  </td>
                                                )}
                                              </tr>
                                            );
                                          })
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}

                      <tr className="bg-slate-50 font-bold text-slate-800 border-t-2 border-slate-200">
                        <td className="p-3" />
                        <td className="p-3">Total proyek</td>
                        <td className="p-3 text-right">
                          {formatPercent(overallRealizationPercent)}
                        </td>
                        <td className="p-3 text-center">
                          {Object.values(activeReport.volumes).filter((v) => v > 0).length}
                        </td>
                        <td className="p-3 text-right">
                          {formatPercent(overallRealizationPercent)}
                        </td>
                        <td className="p-3 text-right text-[11px] font-normal text-slate-500">
                          rencana 100,00%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="pt-2">
                  <h3 className="font-bold text-sm text-slate-800">
                    Riwayat persetujuan
                  </h3>
                  <ul className="list-disc list-inside text-xs text-slate-500 mt-1">
                    {approvedWeeks.length === 0 ? (
                      <li>Belum ada.</li>
                    ) : (
                      approvedWeeks.map((w) => (
                        <li key={w.week}>
                          Minggu ke-{w.week} telah disetujui oleh PPK.
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              </div>
            );
          })()}

          {activeTab === "fisik" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Realisasi fisik per bagian pekerjaan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Otomatis terhitung dari volume di <strong>Database proyek</strong> dan laporan mingguan yang telah disetujui PPK.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                    <tr>
                      <th className="p-3">Kode</th>
                      <th className="p-3">Bagian Pekerjaan</th>
                      <th className="p-3 text-right">Bobot</th>
                      <th className="p-3 w-44">Progres</th>
                      <th className="p-3 text-right">Realisasi</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Kendala</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSegmentStats.map((seg) => (
                      <tr
                        key={seg.code}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="p-3 font-semibold">{seg.code}</td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800">{seg.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {seg.itemCount} item
                          </div>
                        </td>
                        <td className="p-3 text-right">{formatPercent(seg.weight)}</td>
                        <td className="p-3">
                          <div className="bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-[#4338CA] h-full rounded-full transition-all"
                              style={{ width: `${Math.min(100, seg.progress)}%` }}
                            />
                          </div>
                        </td>
                        <td className="p-3 text-right font-bold text-slate-900">
                          {formatPercent(seg.progress)}
                        </td>
                        <td className="p-3 text-center">
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                            {seg.statusLabel}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {seg.openIssues > 0 ? `${seg.openIssues} aktif` : "–"}
                        </td>
                        <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setInspectSegment(seg.code);
                              setActiveTab("mingguan");
                            }}
                            className="border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-white font-medium"
                          >
                            Buka Item
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold text-slate-800 border-t-2 border-slate-200">
                      <td className="p-3" colSpan={2}>
                        Total Proyek
                      </td>
                      <td className="p-3 text-right">100,00%</td>
                      <td className="p-3">
                        <div className="bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#4338CA] h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, overallRealizationPercent)}%`,
                            }}
                          />
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        {formatPercent(overallRealizationPercent)}
                      </td>
                      <td className="p-3" colSpan={3} />
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "anggaran" && (() => {
            const canEditBudget =
              currentRole === "PPK" || currentRole === "Admin Sistem";

            const contractBudget =
              state.projectInfo.nilaiKontrak > 0
                ? state.projectInfo.nilaiKontrak
                : totalItemsAmount;
            const realizedBudget =
              (overallRealizationPercent / 100) * contractBudget;
            const remainingBudget = Math.max(0, contractBudget - realizedBudget);

            const parseMoneyInput = (raw: string | number) => {
              const cleaned = String(raw ?? "").replace(/[^\d]/g, "");
              return Number(cleaned) || 0;
            };

            let runningRp = 0;
            const enrichedTermins = state.termins.map((t) => {
              const amountRp = Math.max(0, Number(t.cumulativePercent) || 0);
              runningRp += amountRp;
              const sharePct =
                contractBudget > 0 ? (amountRp / contractBudget) * 100 : 0;
              const cumPct =
                contractBudget > 0 ? (runningRp / contractBudget) * 100 : 0;
              return {
                ...t,
                amountRp,
                runningRp,
                sharePct,
                cumPct,
              };
            });

            const totalPlannedRp = runningRp;
            const totalPlannedPct =
              contractBudget > 0 ? (totalPlannedRp / contractBudget) * 100 : 0;

            return (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-5">
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      Proyeksi anggaran
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Input langsung jumlah uang (Rp) per tahap pencairan; persentase (%) dihitung otomatis.
                    </p>
                  </div>
                  {canEditBudget && state.termins.length > 0 && (
                    <button
                      onClick={() => {
                        if (!confirm("Hapus semua daftar rencana pencairan?")) return;
                        saveState((prev) => ({
                          ...prev,
                          termins: [],
                          logs: addLog(
                            "mengosongkan semua rencana pencairan termin",
                            prev
                          ),
                        }));
                      }}
                      className="text-xs text-rose-600 border border-rose-200 hover:bg-rose-50 font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus Semua
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                    <div className="text-slate-500">Pagu / Nilai Kontrak</div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {contractBudget > 0 ? formatRupiah(contractBudget) : "Belum diisi"}
                    </div>
                  </div>
                  <div className="bg-indigo-50/70 border border-indigo-200/70 rounded-xl p-3.5">
                    <div className="text-[#4338CA] font-medium">
                      Total Rencana Cair (Rp)
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatRupiah(totalPlannedRp)} ({formatPercent(totalPlannedPct, 1)})
                    </div>
                  </div>
                  <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3.5">
                    <div className="text-emerald-700 font-medium">
                      Nilai Fisik Terealisasi
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatRupiah(realizedBudget)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                    <div className="text-slate-500">Sisa Anggaran Fisik</div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatRupiah(remainingBudget)}
                    </div>
                  </div>
                </div>

                {canEditBudget && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="text-xs font-bold text-slate-700">
                      Tambah Tahap Pencairan (Input Rupiah)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] text-slate-500 mb-1">
                          Nama Tahap
                        </label>
                        <input
                          type="text"
                          value={newTermin.stageName}
                          onChange={(e) =>
                            setNewTermin({ ...newTermin, stageName: e.target.value })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-500 mb-1">
                          Tanggal Rencana
                        </label>
                        <input
                          type="date"
                          value={newTermin.targetDate}
                          onChange={(e) =>
                            setNewTermin({ ...newTermin, targetDate: e.target.value })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-500 mb-1">
                          Jumlah Uang Tahap Ini (Rp)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="Contoh: 1500000000"
                          value={
                            newTermin.cumulativePercent
                              ? newTermin.cumulativePercent.toLocaleString("id-ID")
                              : ""
                          }
                          onChange={(e) =>
                            setNewTermin({
                              ...newTermin,
                              cumulativePercent: parseMoneyInput(e.target.value),
                            })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-right font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          onClick={() => {
                            const rupiahVal = Number(newTermin.cumulativePercent) || 0;
                            if (rupiahVal <= 0) {
                              alert("Masukkan jumlah uang (Rp) lebih dari 0.");
                              return;
                            }
                            const created: TerminPlan = {
                              id: `tr-${Date.now()}`,
                              stageName:
                                newTermin.stageName.trim() ||
                                `Termin ${state.termins.length + 1}`,
                              targetDate: newTermin.targetDate,
                              cumulativePercent: rupiahVal,
                            };
                            const nextNum = state.termins.length + 1;
                            saveState((prev) => ({
                              ...prev,
                              termins: [...prev.termins, created],
                              logs: addLog(
                                `menambahkan rencana pencairan ${created.stageName} (${formatRupiah(
                                  rupiahVal
                                )})`,
                                prev
                              ),
                            }));
                            setNewTermin({
                              stageName: `Termin ${nextNum}`,
                              targetDate: newTermin.targetDate,
                              cumulativePercent: 0,
                            });
                          }}
                          className="w-full bg-[#4338CA] hover:bg-indigo-800 text-white font-semibold rounded-lg px-3 py-2"
                        >
                          + Tambah
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {enrichedTermins.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="p-2.5 text-left">Tahap / Termin</th>
                          <th className="p-2.5 text-left">Tanggal</th>
                          <th className="p-2.5 text-right">Jumlah Uang (Rp)</th>
                          <th className="p-2.5 text-right">Akumulasi Cair (Rp)</th>
                          <th className="p-2.5 text-right">Porsi (%)</th>
                          <th className="p-2.5 text-right">Akumulasi (%)</th>
                          {canEditBudget && <th className="p-2.5 text-center">Aksi</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {enrichedTermins.map((t) => (
                          <tr key={t.id} className="border-t border-slate-100">
                            <td className="p-2">
                              {canEditBudget ? (
                                <input
                                  type="text"
                                  value={t.stageName}
                                  onChange={(e) =>
                                    saveState((prev) => ({
                                      ...prev,
                                      termins: prev.termins.map((x) =>
                                        x.id === t.id
                                          ? { ...x, stageName: e.target.value }
                                          : x
                                      ),
                                    }))
                                  }
                                  className="w-full min-w-[140px] border border-slate-200 rounded px-2 py-1 font-medium"
                                />
                              ) : (
                                t.stageName
                              )}
                            </td>
                            <td className="p-2">{t.targetDate || "-"}</td>
                            <td className="p-2 text-right font-bold">
                              {formatRupiah(t.amountRp)}
                            </td>
                            <td className="p-2 text-right">{formatRupiah(t.runningRp)}</td>
                            <td className="p-2 text-right">{formatPercent(t.sharePct)}</td>
                            <td className="p-2 text-right font-bold text-[#4338CA]">
                              {formatPercent(t.cumPct)}
                            </td>
                            {canEditBudget && (
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => {
                                    if (!confirm(`Hapus tahap pencairan ${t.stageName}?`))
                                      return;
                                    saveState((prev) => ({
                                      ...prev,
                                      termins: prev.termins.filter((x) => x.id !== t.id),
                                      logs: addLog(
                                        `menghapus tahap pencairan ${t.stageName}`,
                                        prev
                                      ),
                                    }));
                                  }}
                                  className="text-rose-600 hover:bg-rose-50 border border-rose-200 px-2.5 py-1 rounded font-medium inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3 h-3" /> Hapus
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

          {activeTab === "rekap" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Rekapitulasi & log aktivitas
                  </h2>
                  <p className="text-xs text-slate-500">
                    Rekap per bagian pekerjaan dan riwayat aktivitas sistem.
                  </p>
                </div>
                <div className="flex gap-2 no-print">
                  <button
                    onClick={handleExportAllData}
                    className="border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    Unduh Excel Lengkap
                  </button>
                  <button
                    onClick={() => handlePrintOfficialReport()}
                    className="border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> Cetak PDF
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                    <tr>
                      <th className="p-3">Kode</th>
                      <th className="p-3">Bagian Pekerjaan</th>
                      <th className="p-3 text-right">Nilai (Rp)</th>
                      <th className="p-3 text-right">Bobot</th>
                      <th className="p-3 text-right">Realisasi</th>
                      <th className="p-3 text-right">Kontribusi</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {segmentStats.map((seg) => (
                      <tr key={seg.code} className="border-b border-slate-100">
                        <td className="p-3 font-semibold">{seg.code}</td>
                        <td className="p-3">{seg.name}</td>
                        <td className="p-3 text-right">{formatRupiah(seg.totalRp)}</td>
                        <td className="p-3 text-right">{formatPercent(seg.weight)}</td>
                        <td className="p-3 text-right">{formatPercent(seg.progress)}</td>
                        <td className="p-3 text-right">{formatPercent(seg.contribution)}</td>
                        <td className="p-3 text-center">{seg.statusLabel}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td className="p-3" colSpan={2}>
                        Total
                      </td>
                      <td className="p-3 text-right">{formatRupiah(totalItemsAmount)}</td>
                      <td className="p-3 text-right">100,00%</td>
                      <td className="p-3 text-right">
                        {formatPercent(overallRealizationPercent)}
                      </td>
                      <td className="p-3 text-right">
                        {formatPercent(overallRealizationPercent)}
                      </td>
                      <td className="p-3" />
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="font-bold text-sm text-slate-800 mb-2">Log aktivitas</h3>
                <div className="space-y-1.5 text-xs">
                  {state.logs.map((lg) => (
                    <div key={lg.id} className="flex flex-wrap gap-2 text-slate-600">
                      <span className="text-slate-400">{lg.timestamp}</span>
                      <span className="font-semibold text-slate-800">{lg.actor}</span>
                      <span>{lg.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "pengguna" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Manajemen pengguna</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Perubahan nama, peran, dan hapus pengguna hanya dapat dilakukan oleh{" "}
                  <strong>Admin Sistem</strong>.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                    <tr>
                      <th className="p-3">Nama</th>
                      <th className="p-3">Username</th>
                      <th className="p-3">Peran</th>
                      <th className="p-3">Hak Akses</th>
                      <th className="p-3">Kontak Notifikasi</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.users.map((u) => {
                      const hakAksesMap: Record<UserRole, string> = {
                        Kontraktor: "Isi volume mingguan, lapor kendala",
                        "Konsultan Supervisi": "Periksa laporan, tindak lanjut kendala",
                        PPK: "Setujui laporan, proyeksi anggaran",
                        Pimpinan: "Lihat semua",
                        "Admin Sistem": "Kelola akun dan peran, lihat semua",
                      };
                      const canEditUser = currentRole === "Admin Sistem";
                      const isRowEditing = editingUserId === u.id;
                      const isSelf = u.username === currentUserRecord?.username;

                      return (
                        <tr
                          key={u.id}
                          className={`border-b border-slate-100 ${
                            isRowEditing ? "bg-indigo-50/40" : ""
                          }`}
                        >
                          <td className="p-3">
                            {canEditUser ? (
                              <input
                                type="text"
                                value={u.name}
                                onChange={(e) => {
                                  const newName = e.target.value;
                                  saveState((prev) => ({
                                    ...prev,
                                    users: prev.users.map((x) =>
                                      x.id === u.id ? { ...x, name: newName } : x
                                    ),
                                  }));
                                }}
                                className="w-full min-w-[180px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                              />
                            ) : (
                              <span className="font-semibold text-slate-800">
                                {u.name}
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-mono text-slate-500">{u.username}</td>
                          <td className="p-3">
                            <select
                              disabled={!canEditUser}
                              value={u.role}
                              onChange={(e) => {
                                const r = e.target.value as UserRole;
                                saveState((prev) => ({
                                  ...prev,
                                  users: prev.users.map((x) =>
                                    x.id === u.id ? { ...x, role: r } : x
                                  ),
                                  logs: addLog(
                                    `mengubah peran pengguna ${u.username} menjadi ${r}`,
                                    prev
                                  ),
                                }));
                              }}
                              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium"
                            >
                              <option value="Kontraktor">Kontraktor</option>
                              <option value="Konsultan Supervisi">
                                Konsultan Supervisi
                              </option>
                              <option value="PPK">PPK</option>
                              <option value="Pimpinan">Pimpinan</option>
                              <option value="Admin Sistem">Admin Sistem</option>
                            </select>
                          </td>
                          <td className="p-3 text-slate-600">{hakAksesMap[u.role]}</td>
                          <td className="p-3 space-y-1.5">
                            <input
                              type="email"
                              placeholder="email@gmail.com"
                              value={u.email}
                              onChange={(e) => {
                                const val = e.target.value;
                                saveState((prev) => ({
                                  ...prev,
                                  users: prev.users.map((x) =>
                                    x.id === u.id ? { ...x, email: val } : x
                                  ),
                                }));
                              }}
                              className="w-full border border-slate-200 rounded px-2.5 py-1 text-xs"
                            />
                            <input
                              type="text"
                              placeholder="No. WA, mis. 0812..."
                              value={u.wa}
                              onChange={(e) => {
                                const val = e.target.value;
                                saveState((prev) => ({
                                  ...prev,
                                  users: prev.users.map((x) =>
                                    x.id === u.id ? { ...x, wa: val } : x
                                  ),
                                }));
                              }}
                              className="w-full border border-slate-200 rounded px-2.5 py-1 text-xs"
                            />
                          </td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                            {canEditUser && (
                              <button
                                onClick={() =>
                                  setEditingUserId(isRowEditing ? null : u.id)
                                }
                                className={`border px-2.5 py-1.5 rounded-lg font-medium inline-flex items-center gap-1 ${
                                  isRowEditing
                                    ? "bg-[#4338CA] text-white border-[#4338CA]"
                                    : "border-slate-200 hover:bg-slate-50 text-slate-700"
                                }`}
                              >
                                <Edit3 className="w-3 h-3" />
                                {isRowEditing ? "Selesai" : "Edit"}
                              </button>
                            )}
                            {canEditUser && !isSelf && state.users.length > 1 && (
                              <button
                                onClick={() => {
                                  if (
                                    !confirm(
                                      `Hapus pengguna ${u.name} (${u.username}) dari daftar?`
                                    )
                                  )
                                    return;
                                  saveState((prev) => ({
                                    ...prev,
                                    users: prev.users.filter((x) => x.id !== u.id),
                                    logs: addLog(
                                      `menghapus pengguna ${u.name} (${u.username})`,
                                      prev
                                    ),
                                  }));
                                  if (editingUserId === u.id) setEditingUserId(null);
                                }}
                                className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-2.5 py-1.5 rounded-lg font-medium inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" /> Hapus
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "database" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Database proyek</h2>
                    <p className="text-xs text-slate-500">
                      Pilih tab di bawah untuk mengelola data awal proyek dengan lebih rapi.
                    </p>
                  </div>
                  <div className="inline-flex bg-slate-100 p-1 rounded-lg text-xs font-semibold">
                    <button
                      onClick={() => setDatabaseSubTab("items")}
                      className={`px-3.5 py-1.5 rounded-md transition ${
                        databaseSubTab === "items"
                          ? "bg-white text-[#4338CA] shadow-sm"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      Item Pekerjaan
                    </button>
                    <button
                      onClick={() => setDatabaseSubTab("plan")}
                      className={`px-3.5 py-1.5 rounded-md transition ${
                        databaseSubTab === "plan"
                          ? "bg-white text-[#4338CA] shadow-sm"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      Jadwal Rencana
                    </button>
                    <button
                      onClick={() => setDatabaseSubTab("info")}
                      className={`px-3.5 py-1.5 rounded-md transition ${
                        databaseSubTab === "info"
                          ? "bg-white text-[#4338CA] shadow-sm"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      Info Proyek
                    </button>
                  </div>
                </div>
              </div>

              {databaseSubTab === "info" && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
                  <h3 className="font-bold text-sm text-slate-800">Info proyek</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-500 mb-1">Nama paket</label>
                      <input
                        type="text"
                        value={state.projectInfo.namaPaket}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              namaPaket: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Nomor kontrak</label>
                      <input
                        type="text"
                        value={state.projectInfo.nomorKontrak}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              nomorKontrak: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Tanggal kontrak</label>
                      <input
                        type="date"
                        value={state.projectInfo.tanggalKontrak}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              tanggalKontrak: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Nilai kontrak (Rp)
                      </label>
                      <input
                        type="number"
                        value={state.projectInfo.nilaiKontrak || ""}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              nilaiKontrak: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Kontraktor pelaksana
                      </label>
                      <input
                        type="text"
                        value={state.projectInfo.kontraktorPelaksana}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              kontraktorPelaksana: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Konsultan supervisi
                      </label>
                      <input
                        type="text"
                        value={state.projectInfo.konsultanSupervisi}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              konsultanSupervisi: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">PPK</label>
                      <input
                        type="text"
                        value={state.projectInfo.ppk}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, ppk: e.target.value },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Satker</label>
                      <input
                        type="text"
                        value={state.projectInfo.satker}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              satker: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Sumber dana / TA
                      </label>
                      <input
                        type="text"
                        value={state.projectInfo.sumberDana}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              sumberDana: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Lokasi</label>
                      <input
                        type="text"
                        value={state.projectInfo.lokasi}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              lokasi: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Tanggal SPMK (mulai)
                      </label>
                      <input
                        type="date"
                        value={state.projectInfo.tanggalSpmk}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              tanggalSpmk: e.target.value,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Masa pelaksanaan (hari kalender)
                      </label>
                      <input
                        type="number"
                        value={state.projectInfo.masaPelaksanaan || ""}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: {
                              ...prev.projectInfo,
                              masaPelaksanaan: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                  </div>
                </div>
              )}

              {databaseSubTab === "plan" && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-3">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-slate-800">
                        Jadwal rencana (Kurva S)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Persen kumulatif rencana per minggu (satu angka per baris, mis. 2.5 atau 15.8).
                      </p>
                    </div>
                    <div className="flex gap-2 text-xs">
                      <button
                        onClick={handleDownloadPlanTemplate}
                        className="border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg font-medium"
                      >
                        Unduh template Excel
                      </button>
                      <label className="border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg font-medium cursor-pointer">
                        Impor Excel
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          onChange={handleImportPlanExcel}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <textarea
                    rows={8}
                    placeholder={"2.5\n6.0\n11.2\n..."}
                    value={planText}
                    onChange={(e) => setPlanText(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-3 text-xs font-mono"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        const parsed = planText
                          .split(/\r?\n|,/)
                          .map((s) => Number(s.trim().replace(",", ".")))
                          .filter((n) => !isNaN(n));
                        saveState((prev) => ({
                          ...prev,
                          planCurve: parsed,
                          logs: addLog(
                            `memperbarui jadwal rencana (${parsed.length} minggu)`,
                            prev
                          ),
                        }));
                        alert("Jadwal rencana (Kurva S) tersimpan!");
                      }}
                      className="bg-[#4338CA] hover:bg-indigo-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                    >
                      Simpan jadwal rencana
                    </button>
                    {state.planCurve.length > 0 && (
                      <button
                        onClick={() => {
                          if (!confirm("Hapus jadwal rencana (Kurva S)?")) return;
                          setPlanText("");
                          saveState((prev) => ({
                            ...prev,
                            planCurve: [],
                            logs: addLog("menghapus jadwal rencana (Kurva S)", prev),
                          }));
                        }}
                        className="border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold px-3.5 py-2 rounded-lg inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus jadwal rencana
                      </button>
                    )}
                  </div>
                </div>
              )}

              {databaseSubTab === "items" && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-slate-800">
                        Item pekerjaan ({state.hpsItems.length} item)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Total nilai item pekerjaan:{" "}
                        <strong>{formatRupiah(totalItemsAmount)}</strong>. Kode, uraian, satuan, volume, dan harga satuan bisa diubah kapan saja (termasuk saat addendum).
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                      <button
                        onClick={() => setShowAddItemForm((v) => !v)}
                        className="border border-[#4338CA]/30 text-[#4338CA] hover:bg-indigo-50 px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Item
                      </button>
                      <button
                        onClick={handleDownloadItemsTemplate}
                        className="border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg font-medium"
                      >
                        Unduh template Excel
                      </button>
                      <label className="border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg font-medium cursor-pointer">
                        Impor Excel
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          onChange={handleImportItemsExcel}
                          className="hidden"
                        />
                      </label>
                      <button
                        onClick={() => setEditingItems(!editingItems)}
                        className="bg-[#4338CA] hover:bg-indigo-800 text-white px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1"
                      >
                        {editingItems ? (
                          <>
                            <Save className="w-3.5 h-3.5" /> Selesai Edit
                          </>
                        ) : (
                          <>
                            <Edit3 className="w-3.5 h-3.5" /> Edit item & nilai
                          </>
                        )}
                      </button>
                      {filledItemsCount > 0 && (
                        <button
                          onClick={() => {
                            if (
                              !confirm(
                                "Hapus/reset seluruh volume & harga satuan item pekerjaan menjadi 0?"
                              )
                            )
                              return;
                            saveState((prev) => ({
                              ...prev,
                              hpsItems: prev.hpsItems.map((x) => ({
                                ...x,
                                volume: 0,
                                unitPrice: 0,
                              })),
                              logs: addLog(
                                "mereset seluruh volume & harga satuan item pekerjaan",
                                prev
                              ),
                            }));
                          }}
                          className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Reset Nilai
                        </button>
                      )}
                    </div>
                  </div>

                  {showAddItemForm && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs items-end">
                      <div>
                        <label className="block font-semibold mb-1">Bagian</label>
                        <select
                          value={newItemDraft.segmentCode}
                          onChange={(e) =>
                            setNewItemDraft({
                              ...newItemDraft,
                              segmentCode: e.target.value,
                            })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg p-2"
                        >
                          {SEGMENTS.map((s) => (
                            <option key={s.code} value={s.code}>
                              {s.code}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Kode</label>
                        <input
                          type="text"
                          placeholder="C.1.9"
                          value={newItemDraft.code}
                          onChange={(e) =>
                            setNewItemDraft({ ...newItemDraft, code: e.target.value })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block font-semibold mb-1">
                          Uraian Pekerjaan
                        </label>
                        <input
                          type="text"
                          placeholder="Uraian item addendum..."
                          value={newItemDraft.description}
                          onChange={(e) =>
                            setNewItemDraft({
                              ...newItemDraft,
                              description: e.target.value,
                            })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg p-2"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Satuan</label>
                        <input
                          type="text"
                          value={newItemDraft.unit}
                          onChange={(e) =>
                            setNewItemDraft({ ...newItemDraft, unit: e.target.value })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg p-2"
                        />
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            const cleanCode = newItemDraft.code.trim();
                            const cleanDesc = newItemDraft.description.trim();
                            const cleanVol = Number(newItemDraft.volume) || 0;
                            const cleanPrice = Number(newItemDraft.unitPrice) || 0;

                            if (!cleanCode || !cleanDesc) {
                              alert("Isi kode dan uraian pekerjaan terlebih dahulu.");
                              return;
                            }

                            const isDuplicate = state.hpsItems.some(
                              (it) =>
                                it.code.trim().toLowerCase() ===
                                cleanCode.toLowerCase()
                            );
                            if (isDuplicate) {
                              alert(
                                `Kode item "${cleanCode}" sudah ada. Gunakan kode berbeda (mis. ${cleanCode}.1 atau tambahkan penanda addendum) agar bobot tidak bentrok.`
                              );
                              return;
                            }

                            if (cleanVol < 0 || cleanPrice < 0) {
                              alert(
                                "Volume dan harga satuan tidak boleh bernilai negatif."
                              );
                              return;
                            }

                            const created = {
                              id: `item-${Date.now()}`,
                              segmentCode: newItemDraft.segmentCode,
                              code: cleanCode,
                              description: cleanDesc,
                              unit: newItemDraft.unit.trim() || "Ls",
                              volume: cleanVol,
                              unitPrice: cleanPrice,
                              ahsp: "",
                            };
                            saveState((prev) => ({
                              ...prev,
                              hpsItems: [...prev.hpsItems, created],
                              logs: addLog(
                                `menambahkan item pekerjaan ${created.code}`,
                                prev
                              ),
                            }));
                            setNewItemDraft({
                              segmentCode: newItemDraft.segmentCode,
                              code: "",
                              description: "",
                              unit: "m3",
                              volume: 0,
                              unitPrice: 0,
                            });
                            setShowAddItemForm(false);
                          }}
                          className="flex-1 bg-[#4338CA] text-white font-semibold rounded-lg px-3 py-2"
                        >
                          Simpan
                        </button>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Volume</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={newItemDraft.volume || ""}
                          onChange={(e) =>
                            setNewItemDraft({
                              ...newItemDraft,
                              volume: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg p-2 text-right"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">
                          Harga Satuan (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={newItemDraft.unitPrice || ""}
                          onChange={(e) =>
                            setNewItemDraft({
                              ...newItemDraft,
                              unitPrice: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg p-2 text-right"
                        />
                      </div>
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Cari kode atau uraian..."
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    className="w-full max-w-sm border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />

                  <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[520px]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200 sticky top-0">
                        <tr>
                          <th className="p-2.5">Kode</th>
                          <th className="p-2.5">Uraian Pekerjaan</th>
                          <th className="p-2.5">Sat</th>
                          <th className="p-2.5 text-right">Volume</th>
                          <th className="p-2.5 text-right">Harga Satuan (Rp)</th>
                          <th className="p-2.5 text-right">Jumlah (Rp)</th>
                          <th className="p-2.5 text-center">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.hpsItems
                          .filter(
                            (it) =>
                              !itemSearch.trim() ||
                              it.code
                                .toLowerCase()
                                .includes(itemSearch.toLowerCase()) ||
                              it.description
                                .toLowerCase()
                                .includes(itemSearch.toLowerCase())
                          )
                          .map((it) => {
                            const hasValues = it.volume > 0 || it.unitPrice > 0;
                            return (
                              <tr
                                key={it.id}
                                className="border-b border-slate-100 hover:bg-slate-50"
                              >
                                <td className="p-2.5 font-mono font-semibold">
                                  {editingItems ? (
                                    <input
                                      type="text"
                                      value={it.code}
                                      onChange={(e) => {
                                        const c = e.target.value;
                                        saveState((prev) => ({
                                          ...prev,
                                          hpsItems: prev.hpsItems.map((x) =>
                                            x.id === it.id ? { ...x, code: c } : x
                                          ),
                                        }));
                                      }}
                                      className="w-20 border border-slate-300 rounded px-2 py-1 font-mono"
                                    />
                                  ) : (
                                    it.code
                                  )}
                                </td>
                                <td className="p-2.5">
                                  {editingItems ? (
                                    <input
                                      type="text"
                                      value={it.description}
                                      onChange={(e) => {
                                        const desc = e.target.value;
                                        saveState((prev) => ({
                                          ...prev,
                                          hpsItems: prev.hpsItems.map((x) =>
                                            x.id === it.id
                                              ? { ...x, description: desc }
                                              : x
                                          ),
                                        }));
                                      }}
                                      className="w-full min-w-[260px] border border-slate-300 rounded px-2 py-1"
                                    />
                                  ) : (
                                    it.description
                                  )}
                                </td>
                                <td className="p-2.5">
                                  {editingItems ? (
                                    <input
                                      type="text"
                                      value={it.unit}
                                      onChange={(e) => {
                                        const u = e.target.value;
                                        saveState((prev) => ({
                                          ...prev,
                                          hpsItems: prev.hpsItems.map((x) =>
                                            x.id === it.id ? { ...x, unit: u } : x
                                          ),
                                        }));
                                      }}
                                      className="w-16 border border-slate-300 rounded px-2 py-1"
                                    />
                                  ) : (
                                    it.unit
                                  )}
                                </td>
                                <td className="p-2.5 text-right">
                                  {editingItems ? (
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={it.volume || ""}
                                      onChange={(e) => {
                                        const v = Number(e.target.value) || 0;
                                        saveState((prev) => ({
                                          ...prev,
                                          hpsItems: prev.hpsItems.map((x) =>
                                            x.id === it.id ? { ...x, volume: v } : x
                                          ),
                                        }));
                                      }}
                                      className="w-24 border border-slate-300 rounded px-2 py-1 text-right"
                                    />
                                  ) : (
                                    formatNumber(it.volume)
                                  )}
                                </td>
                                <td className="p-2.5 text-right">
                                  {editingItems ? (
                                    <input
                                      type="number"
                                      value={it.unitPrice || ""}
                                      onChange={(e) => {
                                        const p = Number(e.target.value) || 0;
                                        saveState((prev) => ({
                                          ...prev,
                                          hpsItems: prev.hpsItems.map((x) =>
                                            x.id === it.id ? { ...x, unitPrice: p } : x
                                          ),
                                        }));
                                      }}
                                      className="w-32 border border-slate-300 rounded px-2 py-1 text-right"
                                    />
                                  ) : (
                                    formatRupiah(it.unitPrice)
                                  )}
                                </td>
                                <td className="p-2.5 text-right font-semibold">
                                  {formatRupiah(it.volume * it.unitPrice)}
                                </td>
                                <td className="p-2.5 text-center whitespace-nowrap">
                                  <button
                                    onClick={() => setEditingItems(true)}
                                    className="border border-slate-200 hover:bg-white text-slate-700 px-2 py-1 rounded font-medium inline-flex items-center gap-1 mr-1"
                                  >
                                    <Edit3 className="w-3 h-3" /> Edit
                                  </button>
                                  {hasValues && (
                                    <button
                                      onClick={() => {
                                        saveState((prev) => ({
                                          ...prev,
                                          hpsItems: prev.hpsItems.map((x) =>
                                            x.id === it.id
                                              ? { ...x, volume: 0, unitPrice: 0 }
                                              : x
                                          ),
                                          logs: addLog(
                                            `menghapus volume & harga item pekerjaan ${it.code}`,
                                            prev
                                          ),
                                        }));
                                      }}
                                      className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-2 py-1 rounded font-medium inline-flex items-center gap-1 mr-1"
                                    >
                                      Reset
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {
                                      if (!confirm(`Hapus item ${it.code}?`)) return;
                                      saveState((prev) => ({
                                        ...prev,
                                        hpsItems: prev.hpsItems.filter((x) => x.id !== it.id),
                                        logs: addLog(
                                          `menghapus item pekerjaan ${it.code}`,
                                          prev
                                        ),
                                      }));
                                    }}
                                    className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-2 py-1 rounded font-medium inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Hapus
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function SidebarBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
        active
          ? "bg-[#4338CA] text-white font-bold shadow-sm"
          : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
