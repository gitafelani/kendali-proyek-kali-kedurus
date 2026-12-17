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
  ChevronRight,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { INITIAL_STATE, SEGMENTS } from "@/lib/initialData";
import {
  NufrepAppState,
  UserRole,
  IssueReport,
  TerminPlan,
} from "@/lib/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import CurveChart from "@/components/CurveChart";

type MenuTab =
  | "dashboard"
  | "kendala"
  | "mingguan"
  | "fisik"
  | "prognosis"
  | "rekap"
  | "pengguna"
  | "master";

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

function formatRupiah(num: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num || 0);
}

function formatMiliar(num: number): string {
  const m = (num || 0) / 1_000_000_000;
  return `Rp ${m.toFixed(2).replace(".", ",")} M`;
}

function formatPercent(num: number, digits = 2): string {
  return `${(num || 0).toFixed(digits).replace(".", ",")}%`;
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getBreadcrumbLabel(tab: MenuTab): string {
  if (tab === "prognosis") return "Anggaran";
  if (tab === "master") return "Database proyek";
  const map: Record<MenuTab, string> = {
    dashboard: "Dashboard",
    kendala: "Laporan kendala",
    mingguan: "Progres mingguan",
    fisik: "Realisasi fisik",
    prognosis: "Anggaran",
    rekap: "Rekapitulasi & Log aktivitas",
    pengguna: "Daftar pengguna",
    master: "Database proyek",
  };
  return map[tab];
}

export default function MonitoringNufrepApp() {
  // Auth states
  const [authChecking, setAuthChecking] = useState(true);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [loginInput, setLoginInput] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // App state dengan default proyek Kedurus Surabaya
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
  const [showMoreContract, setShowMoreContract] = useState(false);

  // Filter bar states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedYear, setSelectedYear] = useState("2026-2027");

  // Master data edit states
  const [planText, setPlanText] = useState("");
  const [editingHps, setEditingHps] = useState(false);
  const [hpsSearch, setHpsSearch] = useState("");

  // Weekly report states
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [inspectSegment, setInspectSegment] = useState<string | null>(null);

  // Issue form & edit states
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

  // User row edit highlight state
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // Termin form states
  const [newTermin, setNewTermin] = useState({
    stageName: "Termin 1",
    targetDate: "",
    cumulativePercent: 0,
  });

  // 1. Check Supabase Auth Session (wajib login ulang saat tab ditutup)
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
      if (session?.user?.email && window.sessionStorage.getItem("nufrep_tab_active")) {
        setSessionEmail(session.user.email);
      } else if (!session) {
        setSessionEmail(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // 2. Load State from Supabase Cloud once authenticated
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
              hpsItems: data.hps_items?.length ? data.hps_items : kedurusDefaultState.hpsItems,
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

  // Match logged-in user (supports both username@nufrep.local and email)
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
  const currentDisplayName = currentUserRecord?.name || sessionEmail || "Pengguna";

  // Persist changes to Supabase Cloud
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

  const addLog = (actionText: string, prevState: NufrepAppState): NufrepAppState["logs"] => {
    const now = new Date();
    const ts = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}/${String(now.getFullYear()).slice(-2)}, ${String(now.getHours()).padStart(2, "0")}.${String(
      now.getMinutes()
    ).padStart(2, "0")}`;
    const actorLabel = `${currentRole} (${currentDisplayName})`;
    return [
      { id: `log-${Date.now()}`, timestamp: ts, actor: actorLabel, action: actionText },
      ...prevState.logs,
    ];
  };

  // Calculations
  const totalHpsAmount = useMemo(() => {
    return state.hpsItems.reduce((acc, it) => acc + it.volume * it.unitPrice, 0);
  }, [state.hpsItems]);

  const filledHpsCount = useMemo(() => {
    return state.hpsItems.filter((it) => it.volume > 0 && it.unitPrice > 0).length;
  }, [state.hpsItems]);

  const filledContractFieldsCount = useMemo(() => {
    const p = state.projectInfo;
    const fields = [
      p.nomorKontrak,
      p.tanggalKontrak,
      p.nilaiKontrak > 0 ? "ok" : "",
      p.kontraktorPelaksana,
      p.konsultanSupervisi,
      p.ppk,
      p.satker,
      p.sumberDana,
      p.lokasi,
      p.tanggalSpmk,
      p.masaPelaksanaan > 0 ? "ok" : "",
    ];
    return fields.filter(Boolean).length;
  }, [state.projectInfo]);

  const getCumulativeVolumeForItem = (itemId: string, upToWeek: number, includeDraft = false) => {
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
    if (totalHpsAmount <= 0) return 0;
    let realizedValue = 0;
    for (const it of state.hpsItems) {
      const cumVol = getCumulativeVolumeForItem(it.id, latestApprovedWeek, false);
      const effectiveVol = Math.min(it.volume, cumVol);
      realizedValue += effectiveVol * it.unitPrice;
    }
    return (realizedValue / totalHpsAmount) * 100;
  }, [state.hpsItems, totalHpsAmount, latestApprovedWeek, state.weeklyReports]);

  const actualCurvePoints = useMemo(() => {
    if (totalHpsAmount <= 0) return [];
    return approvedWeeks.map((rep) => {
      let val = 0;
      for (const it of state.hpsItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, rep.week, false);
        val += Math.min(it.volume, cumVol) * it.unitPrice;
      }
      return { week: rep.week, percent: (val / totalHpsAmount) * 100 };
    });
  }, [approvedWeeks, state.hpsItems, totalHpsAmount]);

  const segmentStats = useMemo(() => {
    return SEGMENTS.map((seg) => {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      const segTotalRp = segItems.reduce((s, it) => s + it.volume * it.unitPrice, 0);
      const weight = totalHpsAmount > 0 ? (segTotalRp / totalHpsAmount) * 100 : 0;

      let segRealizedRp = 0;
      for (const it of segItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, latestApprovedWeek, false);
        segRealizedRp += Math.min(it.volume, cumVol) * it.unitPrice;
      }
      const segProgress = segTotalRp > 0 ? (segRealizedRp / segTotalRp) * 100 : 0;
      const openIssues = state.issues.filter(
        (iss) => iss.segmentCode === seg.code && iss.status !== "Selesai"
      ).length;

      let statusLabel: "Belum mulai" | "Aman" | "Perlu Perhatian" | "Terlambat" = "Belum mulai";
      if (latestApprovedWeek > 0 || segProgress > 0) {
        if (openIssues > 0) statusLabel = "Perlu Perhatian";
        else statusLabel = "Aman";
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
  }, [state.hpsItems, totalHpsAmount, latestApprovedWeek, state.issues, state.weeklyReports]);

  // Login Handler (Username or Email)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!isSupabaseConfigured || !supabase) {
      setLoginError("Konfigurasi Supabase belum tersambung.");
      return;
    }
    setLoginLoading(true);
    const rawInput = loginInput.trim().toLowerCase();
    const resolvedEmail = rawInput.includes("@") ? rawInput : `${rawInput}@nufrep.local`;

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

  // Excel Handlers
  const handleDownloadHpsTemplate = () => {
    const aoa: (string | number | null)[][] = [
      ["Kode", "Uraian", "Satuan", "Volume", "Harga Satuan (Rp)", "Jumlah (Rp)", "Kode analisa"],
    ];

    for (const seg of SEGMENTS) {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      if (segItems.length === 0) continue;

      aoa.push([seg.code, seg.name, null, null, null, null, null]);

      for (const it of segItems) {
        aoa.push([
          it.code,
          it.description,
          it.unit,
          it.volume,
          it.unitPrice,
          it.volume * it.unitPrice,
          it.ahsp || null,
        ]);
      }
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = [
      { wch: 10 },
      { wch: 68 },
      { wch: 10 },
      { wch: 14 },
      { wch: 20 },
      { wch: 22 },
      { wch: 18 },
    ];

    let currentRow = 2;
    for (const seg of SEGMENTS) {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      if (segItems.length === 0) continue;
      currentRow++;
      for (const it of segItems) {
        const cellRef = `F${currentRow}`;
        ws[cellRef] = {
          t: "n",
          f: `D${currentRow}*E${currentRow}`,
          v: it.volume * it.unitPrice,
        };
        currentRow++;
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "HPS");
    XLSX.writeFile(wb, "HPS Sistem Monitoring NUFReP - Kali Kedurus Surabaya.xlsx");
  };

  const handleImportHpsExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json<Record<string, any>>(ws);

      saveState((prev) => {
        const updatedItems = prev.hpsItems.map((it) => {
          const match = data.find((r) => {
            const kodeVal = String(r.Kode ?? r.KODE ?? "").trim();
            const uraianVal = String(r.Uraian ?? r.URAIAN ?? "").trim();
            return kodeVal === it.code || (uraianVal !== "" && uraianVal === it.description);
          });
          if (match) {
            const rawVol = match.Volume ?? match.VOLUME;
            const rawPrice =
              match["Harga Satuan (Rp)"] ?? match.Harga_Satuan ?? match.HARGA_SATUAN;
            return {
              ...it,
              volume: Number(rawVol) || 0,
              unitPrice: Number(rawPrice) || 0,
            };
          }
          return it;
        });
        return {
          ...prev,
          hpsItems: updatedItems,
          logs: addLog("mengimpor data volume & harga satuan HPS dari Excel", prev),
        };
      });
      alert("Data HPS berhasil diimpor dari Excel!");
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

  // ---------------- EKSPOR EXCEL LENGKAP & RAPI (5 SHEET) ----------------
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

    const budgetBase =
      state.projectInfo.nilaiKontrak > 0 ? state.projectInfo.nilaiKontrak : totalHpsAmount;
    const realizedRpTotal = (overallRealizationPercent / 100) * totalHpsAmount;
    const planAtLatestWeek =
      latestApprovedWeek > 0 && state.planCurve[latestApprovedWeek - 1] !== undefined
        ? state.planCurve[latestApprovedWeek - 1]
        : null;

    // 1. SHEET RINGKASAN PROYEK
    const summaryAoa: (string | number | null)[][] = [
      ["KEMENTERIAN PEKERJAAN UMUM - DIREKTORAT JENDERAL SUMBER DAYA AIR"],
      ["BALAI BESAR WILAYAH SUNGAI BRANTAS · SISTEM MONITORING NUFReP"],
      [`Dicetak pada: ${exportTimeLabel} WIB oleh ${currentRole} (${currentDisplayName})`],
      [],
      ["A. IDENTITAS PAKET PEKERJAAN", null],
      ["Nama Paket", state.projectInfo.namaPaket],
      ["Nomor Kontrak", state.projectInfo.nomorKontrak || "-"],
      ["Tanggal Kontrak", state.projectInfo.tanggalKontrak || "-"],
      ["Nilai Kontrak (Rp)", state.projectInfo.nilaiKontrak || 0],
      ["Total Nilai HPS (Rp)", totalHpsAmount],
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
      ["Minggu Laporan Disetujui Terakhir", latestApprovedWeek > 0 ? `Minggu ke-${latestApprovedWeek}` : "Belum ada"],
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
      ["Sisa Nilai Pekerjaan HPS (Rp)", Math.max(0, Math.round(totalHpsAmount - realizedRpTotal))],
      ["Total Kendala Aktif (Belum Selesai)", state.issues.filter((i) => i.status !== "Selesai").length],
    ];

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
    wsSummary["!cols"] = [{ wch: 36 }, { wch: 58 }];
    wsSummary["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 1 } },
    ];
    if (wsSummary["B9"]) wsSummary["B9"].z = "#,##0";
    if (wsSummary["B10"]) wsSummary["B10"].z = "#,##0";
    if (wsSummary["B25"]) wsSummary["B25"].z = "#,##0";
    if (wsSummary["B26"]) wsSummary["B26"].z = "#,##0";
    XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan_Proyek");

    // 2. SHEET REKAP SEGMEN
    const segAoa: (string | number | null)[][] = [
      ["REKAPITULASI REALISASI FISIK PER SEGMEN"],
      [state.projectInfo.namaPaket],
      [],
      [
        "Kode",
        "Nama Segmen Pekerjaan",
        "Jumlah Item",
        "Nilai HPS Segmen (Rp)",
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

    const segStartRow = 5;
    const segEndRow = segStartRow + segmentStats.length - 1;
    const segTotalRow = segEndRow + 1;
    segAoa.push([
      "TOTAL",
      "SELURUH SEGMEN PEKERJAAN",
      null,
      null,
      null,
      Number(overallRealizationPercent.toFixed(2)),
      null,
      null,
      "-",
    ]);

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
    wsSeg["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
    ];

    for (let r = segStartRow; r <= segEndRow; r++) {
      if (wsSeg[`D${r}`]) wsSeg[`D${r}`].z = "#,##0";
      if (wsSeg[`E${r}`]) wsSeg[`E${r}`].z = "0.00";
      if (wsSeg[`F${r}`]) wsSeg[`F${r}`].z = "0.00";
      if (wsSeg[`G${r}`]) wsSeg[`G${r}`].z = "0.00";
    }
    wsSeg[`C${segTotalRow}`] = { t: "n", f: `SUM(C${segStartRow}:C${segEndRow})` };
    wsSeg[`D${segTotalRow}`] = {
      t: "n",
      f: `SUM(D${segStartRow}:D${segEndRow})`,
      z: "#,##0",
    };
    wsSeg[`E${segTotalRow}`] = {
      t: "n",
      f: `SUM(E${segStartRow}:E${segEndRow})`,
      z: "0.00",
    };
    if (wsSeg[`F${segTotalRow}`]) wsSeg[`F${segTotalRow}`].z = "0.00";
    wsSeg[`G${segTotalRow}`] = {
      t: "n",
      f: `SUM(G${segStartRow}:G${segEndRow})`,
      z: "0.00",
    };
    wsSeg[`H${segTotalRow}`] = { t: "n", f: `SUM(H${segStartRow}:H${segEndRow})` };
    XLSX.utils.book_append_sheet(wb, wsSeg, "Rekap_Segmen");

    // 3. SHEET ITEM HPS & REALISASI VOLUME
    const hpsAoa: (string | number | null)[][] = [
      ["DAFTAR KUANTITAS & HARGA (HPS) SERTA REALISASI VOLUME"],
      [state.projectInfo.namaPaket],
      [],
      [
        "Kode",
        "Uraian Pekerjaan",
        "Satuan",
        "Volume HPS",
        "Harga Satuan (Rp)",
        "Jumlah HPS (Rp)",
        "Vol. Realisasi",
        "Progres Item (%)",
        "Kode AHSP",
      ],
    ];

    const hpsFormulaRows: number[] = [];
    for (const seg of SEGMENTS) {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      if (segItems.length === 0) continue;
      hpsAoa.push([seg.code, seg.name.toUpperCase(), null, null, null, null, null, null, null]);

      for (const it of segItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, latestApprovedWeek, false);
        const itemPct = it.volume > 0 ? Math.min(100, (cumVol / it.volume) * 100) : 0;
        hpsAoa.push([
          it.code,
          it.description,
          it.unit,
          it.volume,
          it.unitPrice,
          it.volume * it.unitPrice,
          cumVol,
          Number(itemPct.toFixed(2)),
          it.ahsp || "-",
        ]);
        hpsFormulaRows.push(hpsAoa.length);
      }
    }

    const hpsTotalRow = hpsAoa.length + 1;
    hpsAoa.push([
      "TOTAL",
      "JUMLAH TOTAL NILAI HPS (SEBELUM PPN)",
      null,
      null,
      null,
      totalHpsAmount,
      null,
      Number(overallRealizationPercent.toFixed(2)),
      null,
    ]);

    const wsHps = XLSX.utils.aoa_to_sheet(hpsAoa);
    wsHps["!cols"] = [
      { wch: 11 },
      { wch: 62 },
      { wch: 10 },
      { wch: 14 },
      { wch: 19 },
      { wch: 21 },
      { wch: 15 },
      { wch: 16 },
      { wch: 16 },
    ];
    wsHps["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
    ];

    for (const r of hpsFormulaRows) {
      if (wsHps[`D${r}`]) wsHps[`D${r}`].z = "#,##0.00";
      if (wsHps[`E${r}`]) wsHps[`E${r}`].z = "#,##0";
      wsHps[`F${r}`] = {
        t: "n",
        f: `D${r}*E${r}`,
        z: "#,##0",
      };
      if (wsHps[`G${r}`]) wsHps[`G${r}`].z = "#,##0.00";
      if (wsHps[`H${r}`]) wsHps[`H${r}`].z = "0.00";
    }
    if (hpsFormulaRows.length > 0) {
      const sumExpr = hpsFormulaRows.map((r) => `F${r}`).join("+");
      wsHps[`F${hpsTotalRow}`] = { t: "n", f: sumExpr, z: "#,##0" };
    }
    XLSX.utils.book_append_sheet(wb, wsHps, "Item_HPS");

    // 4. SHEET PROYEKSI ANGGARAN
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
    if (state.termins.length === 0) {
      terminAoa.push([1, "Belum ada rencana pencairan yang diinput", "-", 0, 0, 0, 0]);
    } else {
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
    }

    const tStart = 6;
    const tEnd = terminAoa.length;
    const tTotalRow = tEnd + 1;
    terminAoa.push([
      null,
      "TOTAL RENCANA PENCAIRAN",
      null,
      null,
      accTerminRp,
      null,
      budgetBase > 0 ? Number(((accTerminRp / budgetBase) * 100).toFixed(2)) : 0,
    ]);

    const wsTermin = XLSX.utils.aoa_to_sheet(terminAoa);
    wsTermin["!cols"] = [
      { wch: 6 },
      { wch: 30 },
      { wch: 18 },
      { wch: 24 },
      { wch: 24 },
      { wch: 16 },
      { wch: 16 },
    ];
    wsTermin["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 6 } },
    ];
    for (let r = tStart; r <= tEnd; r++) {
      if (wsTermin[`D${r}`]) wsTermin[`D${r}`].z = "#,##0";
      if (wsTermin[`E${r}`]) wsTermin[`E${r}`].z = "#,##0";
      if (wsTermin[`F${r}`]) wsTermin[`F${r}`].z = "0.00";
      if (wsTermin[`G${r}`]) wsTermin[`G${r}`].z = "0.00";
    }
    wsTermin[`D${tTotalRow}`] = { t: "n", f: `SUM(D${tStart}:D${tEnd})`, z: "#,##0" };
    if (wsTermin[`E${tTotalRow}`]) wsTermin[`E${tTotalRow}`].z = "#,##0";
    wsTermin[`F${tTotalRow}`] = { t: "n", f: `SUM(F${tStart}:F${tEnd})`, z: "0.00" };
    if (wsTermin[`G${tTotalRow}`]) wsTermin[`G${tTotalRow}`].z = "0.00";
    XLSX.utils.book_append_sheet(wb, wsTermin, "Proyeksi_Anggaran");

    // 5. SHEET KENDALA AGHT & KURVA S MINGGUAN
    const totalWeeksCount = Math.max(
      state.planCurve.length,
      approvedWeeks.length > 0 ? approvedWeeks[approvedWeeks.length - 1].week : 0,
      1
    );

    const extraAoa: (string | number | null)[][] = [
      ["LAPORAN KENDALA (AGHT) & DATA KURVA S MINGGUAN"],
      [state.projectInfo.namaPaket],
      [],
      ["A. DAFTAR KENDALA LAPANGAN (AGHT)", null, null, null, null, null],
      ["No", "Tanggal", "Segmen", "Kategori", "Uraian Kendala", "Tindak Lanjut / Status"],
    ];

    if (state.issues.length === 0) {
      extraAoa.push([1, "-", "-", "-", "Tidak ada laporan kendala tercatat.", "-"]);
    } else {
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
    }

    extraAoa.push([]);
    extraAoa.push(["B. TABEL KURVA S (RENCANA VS REALISASI)", null, null, null, null, null]);
    extraAoa.push([
      "Minggu ke",
      "Rencana Kumulatif (%)",
      "Realisasi Kumulatif (%)",
      "Deviasi (%)",
      "Status Laporan",
      null,
    ]);

    for (let w = 1; w <= totalWeeksCount; w++) {
      const planVal =
        state.planCurve[w - 1] !== undefined ? Number(state.planCurve[w - 1].toFixed(2)) : null;
      const actualPt = actualCurvePoints.find((pt) => pt.week === w);
      const actualVal = actualPt ? Number(actualPt.percent.toFixed(2)) : null;
      const devVal =
        planVal !== null && actualVal !== null ? Number((actualVal - planVal).toFixed(2)) : null;
      const rep = state.weeklyReports.find((r) => r.week === w);
      extraAoa.push([w, planVal, actualVal, devVal, rep ? rep.status : "-", null]);
    }

    const wsExtra = XLSX.utils.aoa_to_sheet(extraAoa);
    wsExtra["!cols"] = [
      { wch: 12 },
      { wch: 22 },
      { wch: 22 },
      { wch: 16 },
      { wch: 52 },
      { wch: 26 },
    ];
    wsExtra["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
    ];
    XLSX.utils.book_append_sheet(wb, wsExtra, "Kendala_dan_KurvaS");

    saveState((prev) => ({
      ...prev,
      logs: addLog("mengekspor laporan & backup Excel lengkap (5 sheet)", prev),
    }));

    XLSX.writeFile(wb, `Laporan_Monitoring_NUFReP_Kedurus_${dateStamp}.xlsx`);
  };

  // ---------------- CETAK PDF RESMI SESUAI FORMAT LAPORAN PROGRES MINGGUAN ----------------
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
      const weight = totalHpsAmount > 0 ? (segTotalRp / totalHpsAmount) * 100 : 0;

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

      let statusText = "Belum mulai";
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

    const overallRealPct = totalHpsAmount > 0 ? (totalRealizedRp / totalHpsAmount) * 100 : 0;
    const planTarget =
      effectiveWeekForCalc > 0 && state.planCurve[effectiveWeekForCalc - 1] !== undefined
        ? state.planCurve[effectiveWeekForCalc - 1]
        : null;
    const devPct = planTarget !== null ? overallRealPct - planTarget : null;

    const maxWeeks = Math.max(40, state.planCurve.length || 40);
    const svgW = 720;
    const svgH = 220;
    const padL = 48;
    const padR = 20;
    const padT = 18;
    const padB = 28;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const getX = (w: number) => padL + (Math.min(w, maxWeeks) / maxWeeks) * plotW;
    const getY = (pct: number) => padT + plotH - (Math.min(Math.max(pct, 0), 100) / 100) * plotH;

    let planPolyline = "";
    if (state.planCurve.length > 0) {
      const pts = [`${getX(0)},${getY(0)}`];
      state.planCurve.forEach((p, idx) => {
        pts.push(`${getX(idx + 1)},${getY(p)}`);
      });
      planPolyline = `<polyline fill="none" stroke="#2563EB" stroke-width="2" stroke-dasharray="5,4" points="${pts.join(
        " "
      )}" />`;
    }

    const actualPtsList = [`${getX(0)},${getY(0)}`];
    approvedWeeks.forEach((rep) => {
      let val = 0;
      for (const it of state.hpsItems) {
        const cumVol = getCumulativeVolumeForItem(it.id, rep.week, false);
        val += Math.min(it.volume, cumVol) * it.unitPrice;
      }
      const pct = totalHpsAmount > 0 ? (val / totalHpsAmount) * 100 : 0;
      actualPtsList.push(`${getX(rep.week)},${getY(pct)}`);
    });
    const lastActualPt = actualPtsList[actualPtsList.length - 1].split(",");
    const actualPolyline = `<polyline fill="none" stroke="#4338CA" stroke-width="2.5" points="${actualPtsList.join(
      " "
    )}" /><circle cx="${lastActualPt[0]}" cy="${lastActualPt[1]}" r="4.5" fill="#4338CA" /><text x="${
      Number(lastActualPt[0]) + 8
    }" y="${
      Number(lastActualPt[1]) - 6
    }" font-size="11" font-weight="bold" fill="#4338CA">${formatPercent(overallRealPct)}</text>`;

    let terminPolyline = "";
    if (state.termins.length > 0) {
      const budgetBase = state.projectInfo.nilaiKontrak || totalHpsAmount;
      const tPts = [`${getX(0)},${getY(0)}`];
      let accRp = 0;
      state.termins.forEach((t, idx) => {
        accRp += Math.max(0, Number(t.cumulativePercent) || 0);
        const pct = budgetBase > 0 ? Math.min(100, (accRp / budgetBase) * 100) : 0;
        tPts.push(`${getX((idx + 1) * 10)},${getY(pct)}`);
      });
      terminPolyline = `<polyline fill="none" stroke="#10B981" stroke-width="2" points="${tPts.join(
        " "
      )}" />`;
    }

    let yGridHtml = "";
    [0, 20, 40, 60, 80, 100].forEach((val) => {
      const y = getY(val);
      yGridHtml += `<line x1="${padL}" y1="${y}" x2="${
        svgW - padR
      }" y2="${y}" stroke="#E2E8F0" stroke-width="1" />`;
      yGridHtml += `<text x="${padL - 8}" y="${
        y + 4
      }" text-anchor="end" font-size="10" fill="#64748B">${val} %</text>`;
    });

    let xLabelsHtml = `<text x="${getX(0)}" y="${
      svgH - 8
    }" text-anchor="middle" font-size="10" fill="#64748B">Mulai</text>`;
    for (let w = 5; w <= maxWeeks; w += 5) {
      xLabelsHtml += `<text x="${getX(w)}" y="${
        svgH - 8
      }" text-anchor="middle" font-size="10" fill="#64748B">M${w}</text>`;
    }

    const kurvaSvg = `
      <svg viewBox="0 0 ${svgW} ${svgH}" width="100%" height="190" xmlns="http://www.w3.org/2000/svg">
        ${yGridHtml}
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${
      padT + plotH
    }" stroke="#94A3B8" stroke-width="1" stroke-dasharray="3,3" />
        ${xLabelsHtml}
        ${planPolyline}
        ${terminPolyline}
        ${actualPolyline}
      </svg>
    `;

    const openIssues = state.issues.filter((i) => i.status !== "Selesai");
    const now = new Date();
    const printDateStr = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now);
    const printTimeStr = `${String(now.getHours()).padStart(2, "0")}.${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const docTitle = `Laporan Progres Minggu ke-${reportWeek} - ${state.projectInfo.namaPaket}`;

    const segmentRowsHtml = computedSegments
      .map(
        (s) => `
        <tr>
          <td style="font-weight:600;">${escapeHtml(s.code)}</td>
          <td>${escapeHtml(s.name)}</td>
          <td style="text-align:right;">${
            s.totalRp > 0 ? formatRupiah(s.totalRp) : ""
          }</td>
          <td style="text-align:right;">${formatPercent(s.weight)}</td>
          <td style="text-align:right;">${formatPercent(s.progress)}</td>
          <td style="text-align:right;">${formatPercent(s.contribution)}</td>
          <td>${escapeHtml(s.statusText)}</td>
        </tr>
      `
      )
      .join("");

    const issuesHtml =
      openIssues.length === 0
        ? `<p style="font-size:10.5px; color:#334155; margin:6px 0 0 0;">Tidak ada kendala terbuka.</p>`
        : `<table class="data-table" style="margin-top:6px;">
            <thead>
              <tr>
                <th style="width:75px;">Tanggal</th>
                <th style="width:65px;">Segmen</th>
                <th style="width:90px;">Kategori</th>
                <th>Uraian Kendala</th>
                <th style="width:120px;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${openIssues
                .map(
                  (iss) => `
                <tr>
                  <td>${escapeHtml(iss.date)}</td>
                  <td>${escapeHtml(iss.segmentCode)}</td>
                  <td>${escapeHtml(iss.category)}</td>
                  <td>${escapeHtml(iss.description)}</td>
                  <td>${escapeHtml(iss.status)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>`;

    const printHtml = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(docTitle)}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 14mm 15mm 14mm 15mm;
          }
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #1E293B;
            margin: 0;
            padding: 0;
            font-size: 11px;
            line-height: 1.4;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .kop-header {
            display: flex;
            align-items: center;
            gap: 14px;
            border-bottom: 3px solid #4338CA;
            padding-bottom: 10px;
            margin-bottom: 14px;
          }
          .kop-text {
            flex: 1;
          }
          .kop-kementerian {
            font-size: 13px;
            font-weight: 800;
            color: #1E1B4B;
            letter-spacing: 0.3px;
          }
          .kop-ditjen {
            font-size: 11.5px;
            font-weight: 700;
            color: #1E293B;
          }
          .kop-balai {
            font-size: 11px;
            font-weight: 700;
            color: #334155;
          }
          .report-title-box {
            text-align: center;
            margin-bottom: 14px;
          }
          .report-title {
            font-size: 14px;
            font-weight: 800;
            color: #1E1B4B;
            text-transform: uppercase;
            margin: 0;
          }
          .report-subtitle {
            font-size: 10.5px;
            color: #64748B;
            margin-top: 2px;
          }
          .section-bar {
            background-color: #1E1B4B;
            color: #FFFFFF;
            font-weight: 700;
            font-size: 11px;
            padding: 5px 10px;
            margin-top: 12px;
            margin-bottom: 6px;
            border-left: 4px solid #4338CA;
          }
          .info-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
          }
          .info-table td {
            padding: 4px 6px;
            border-bottom: 1px solid #E2E8F0;
            vertical-align: top;
          }
          .info-label {
            width: 210px;
            color: #475569;
            font-weight: 600;
          }
          .info-val {
            color: #0F172A;
            font-weight: 600;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-top: 6px;
          }
          .summary-card {
            border: 1px solid #CBD5E1;
            border-radius: 6px;
            padding: 8px 10px;
            background: #F8FAFC;
          }
          .summary-card-label {
            font-size: 9.5px;
            color: #64748B;
          }
          .summary-card-val {
            font-size: 14px;
            font-weight: 800;
            color: #1E1B4B;
            margin-top: 2px;
          }
          .summary-note {
            font-size: 10px;
            color: #475569;
            margin-top: 6px;
          }
          .curve-box {
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            padding: 8px;
            margin-top: 4px;
          }
          .curve-legend {
            font-size: 9.5px;
            color: #475569;
            margin-top: 4px;
          }
          .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
          }
          .data-table th {
            background-color: #F1F5F9;
            color: #334155;
            font-weight: 700;
            text-align: left;
            padding: 5px 6px;
            border: 1px solid #CBD5E1;
          }
          .data-table td {
            padding: 4.5px 6px;
            border: 1px solid #CBD5E1;
            vertical-align: top;
          }
          .sign-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin-top: 24px;
            text-align: center;
            font-size: 10.5px;
            page-break-inside: avoid;
          }
          .sign-space {
            height: 58px;
          }
          .footer-meta {
            margin-top: 18px;
            padding-top: 8px;
            border-top: 1px solid #CBD5E1;
            font-size: 9px;
            color: #64748B;
            font-style: italic;
          }
        </style>
      </head>
      <body>
        <div class="kop-header">
          <svg viewBox="0 0 100 100" width="46" height="46" xmlns="http://www.w3.org/2000/svg">
            <rect x="0" y="0" width="100" height="100" fill="#FDB913" />
            <rect x="3" y="3" width="94" height="94" fill="none" stroke="#001489" stroke-width="4.5" />
            <path d="M 21 8 H 58 V 55 C 58 67 66 74 75 74 C 83 74 88 68 88 59 H 93 V 92 H 57 C 57 79 47 70 35 70 C 23 70 14 79 14 92 H 7 V 57 H 21 C 38 57 50 45 50 32 C 50 20 39 13 21 13 Z" fill="#001489" />
          </svg>
          <div class="kop-text">
            <div class="kop-kementerian">KEMENTERIAN PEKERJAAN UMUM</div>
            <div class="kop-ditjen">DIREKTORAT JENDERAL SUMBER DAYA AIR</div>
            <div class="kop-balai">BALAI BESAR WILAYAH SUNGAI BRANTAS</div>
          </div>
        </div>

        <div class="report-title-box">
          <h1 class="report-title">LAPORAN PROGRES FISIK MINGGUAN</h1>
          <div class="report-subtitle">
            ${
              reportWeek === 0 && approvedWeeks.length === 0
                ? "Belum ada laporan mingguan yang disetujui"
                : `Periode Minggu ke-${reportWeek} (${
                    activeReport ? activeReport.status : "Disetujui"
                  })`
            }
          </div>
        </div>

        <div class="section-bar">A. Data Paket</div>
        <table class="info-table">
          <tr>
            <td class="info-label">Nama paket</td>
            <td class="info-val">${escapeHtml(state.projectInfo.namaPaket)}</td>
          </tr>
          <tr>
            <td class="info-label">Nomor / tanggal kontrak</td>
            <td class="info-val">${escapeHtml(state.projectInfo.nomorKontrak || "-")} / ${escapeHtml(
      state.projectInfo.tanggalKontrak || "-"
    )}</td>
          </tr>
          <tr>
            <td class="info-label">Nilai kontrak</td>
            <td class="info-val">${
              state.projectInfo.nilaiKontrak > 0
                ? formatRupiah(state.projectInfo.nilaiKontrak)
                : "-"
            }</td>
          </tr>
          <tr>
            <td class="info-label">Kontraktor pelaksana</td>
            <td class="info-val">${escapeHtml(state.projectInfo.kontraktorPelaksana || "-")}</td>
          </tr>
          <tr>
            <td class="info-label">Konsultan supervisi</td>
            <td class="info-val">${escapeHtml(state.projectInfo.konsultanSupervisi || "-")}</td>
          </tr>
          <tr>
            <td class="info-label">Lokasi</td>
            <td class="info-val">${escapeHtml(state.projectInfo.lokasi || "-")}</td>
          </tr>
          <tr>
            <td class="info-label">Sumber dana / TA</td>
            <td class="info-val">${escapeHtml(state.projectInfo.sumberDana || "-")}</td>
          </tr>
          <tr>
            <td class="info-label">Tanggal SPMK / masa pelaksanaan</td>
            <td class="info-val">${escapeHtml(state.projectInfo.tanggalSpmk || "-")} / ${
      state.projectInfo.masaPelaksanaan > 0
        ? `${state.projectInfo.masaPelaksanaan} hari kalender`
        : "-"
    }</td>
          </tr>
        </table>

        <div class="section-bar">B. Ringkasan Progres</div>
        <div class="summary-grid">
          <div class="summary-card">
            <div class="summary-card-label">Realisasi fisik</div>
            <div class="summary-card-val">${formatPercent(overallRealPct)}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-label">${
              planTarget !== null ? "Rencana" : "Rencana (belum diisi)"
            }</div>
            <div class="summary-card-val">${
              planTarget !== null ? formatPercent(planTarget) : "—"
            }</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-label">Deviasi</div>
            <div class="summary-card-val">${
              devPct !== null ? `${devPct >= 0 ? "+" : ""}${formatPercent(devPct)}` : "—"
            }</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-label">Status</div>
            <div class="summary-card-val" style="font-size:12px;">${
              effectiveWeekForCalc === 0 ? "Belum mulai" : "Berjalan"
            }</div>
          </div>
        </div>
        <div class="summary-note">
          Nilai HPS (sebelum PPN): <strong>${
            totalHpsAmount > 0 ? formatRupiah(totalHpsAmount) : "belum diisi"
          }</strong> &nbsp;·&nbsp; Nilai terealisasi: <strong>${
      totalRealizedRp > 0 ? formatRupiah(totalRealizedRp) : "-"
    }</strong>
        </div>

        <div class="section-bar">C. Kurva S</div>
        <div class="curve-box">
          ${kurvaSvg}
          <div class="curve-legend">
            Garis putus-putus biru = rencana &nbsp;·&nbsp; garis indigo = realisasi &nbsp;·&nbsp; garis hijau = rencana pencairan
          </div>
        </div>

        <div class="section-bar">D. Progres per Segmen</div>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:45px;">Kode</th>
              <th>Segmen</th>
              <th style="width:115px; text-align:right;">Nilai (Rp)</th>
              <th style="width:55px; text-align:right;">Bobot</th>
              <th style="width:65px; text-align:right;">Progres segmen</th>
              <th style="width:65px; text-align:right;">Kontribusi</th>
              <th style="width:80px;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${segmentRowsHtml}
          </tbody>
        </table>

        <div class="section-bar">E. Kendala yang Belum Selesai (${openIssues.length})</div>
        ${issuesHtml}

        <div class="sign-grid">
          <div>
            <div>Dibuat oleh,</div>
            <div style="font-weight:700;">Kontraktor Pelaksana</div>
            <div class="sign-space"></div>
            <div>(..................................................)</div>
          </div>
          <div>
            <div>Diperiksa oleh,</div>
            <div style="font-weight:700;">Konsultan Supervisi</div>
            <div class="sign-space"></div>
            <div>(..................................................)</div>
          </div>
          <div>
            <div>Disetujui oleh,</div>
            <div style="font-weight:700;">Pejabat Pembuat Komitmen</div>
            <div class="sign-space"></div>
            <div>(..................................................)</div>
          </div>
        </div>

        <div class="footer-meta">
          Dicetak dari Sistem Monitoring NUFReP oleh ${escapeHtml(currentRole)} (${escapeHtml(
      currentDisplayName
    )}) pada ${printDateStr} pukul ${printTimeStr}.
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 250);
          };
        </script>
      </body>
      </html>
    `;

    const printWindow = window.open("", "_blank", "width=950,height=850");
    if (!printWindow) {
      alert("Pop-up diblokir oleh browser. Izinkan pop-up untuk situs ini agar dapat mencetak PDF.");
      return;
    }
    printWindow.document.open();
    printWindow.document.write(printHtml);
    printWindow.document.close();
  };

  const activeReport =
    state.weeklyReports.find((r) => r.week === selectedWeek) ||
    state.weeklyReports[state.weeklyReports.length - 1];

  const handleReportTransition = (nextStatus: "Draft" | "Diajukan" | "Diperiksa" | "Disetujui") => {
    saveState((prev) => {
      const updatedReports = prev.weeklyReports.map((r) =>
        r.week === activeReport.week ? { ...r, status: nextStatus } : r
      );
      let nextHpsLocked = prev.hpsLocked;
      if (nextStatus === "Disetujui") {
        nextHpsLocked = true;
        const nextWeekNum = activeReport.week + 1;
        if (!updatedReports.some((r) => r.week === nextWeekNum)) {
          updatedReports.push({ week: nextWeekNum, status: "Draft", volumes: {} });
        }
      }
      return {
        ...prev,
        hpsLocked: nextHpsLocked,
        weeklyReports: updatedReports,
        logs: addLog(`mengubah status laporan minggu ke-${activeReport.week} menjadi ${nextStatus}`, prev),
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

  // ---------------- LOGIN SCREEN ----------------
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
                <div className="font-bold text-lg leading-tight text-slate-900">Monitoring NUFReP</div>
                <div className="text-xs text-slate-500">
                  Pengendali Banjir Kali Kedurus Di Kota Surabaya
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <h1 className="text-base font-bold text-slate-800">Masuk ke Sistem Pengendalian</h1>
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
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const currentPlanTarget =
    latestApprovedWeek > 0 && state.planCurve[latestApprovedWeek - 1] !== undefined
      ? state.planCurve[latestApprovedWeek - 1]
      : null;

  const deviationPercent =
    currentPlanTarget !== null ? overallRealizationPercent - currentPlanTarget : null;

  const overallStatusBadge =
    latestApprovedWeek === 0 && overallRealizationPercent === 0
      ? { label: "Belum mulai", cls: "bg-slate-100 text-slate-600" }
      : deviationPercent !== null && deviationPercent < -5
      ? { label: "Terlambat", cls: "bg-rose-100 text-rose-700" }
      : deviationPercent !== null && deviationPercent < 0
      ? { label: "Perlu Perhatian", cls: "bg-amber-100 text-amber-700" }
      : { label: "Aman", cls: "bg-emerald-100 text-emerald-700" };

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
              <div className="font-bold text-lg leading-tight text-[#4338CA]">NUFReP</div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="font-semibold text-sm text-slate-800">{currentDisplayName}</div>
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
                active={activeTab === "prognosis"}
                onClick={() => setActiveTab("prognosis")}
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
                active={activeTab === "master"}
                onClick={() => setActiveTab("master")}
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
        {/* TOP FILTER BAR */}
        <header className="bg-white text-slate-800 px-4 py-3 flex flex-wrap items-center gap-2.5 border-b border-slate-200 no-print">
          <span className="text-xs font-semibold text-slate-500 mr-1">Filter</span>
          <select className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-medium rounded-lg px-3 py-2 max-w-[220px] truncate">
            <option>{state.projectInfo.namaPaket}</option>
          </select>

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari pekerjaan / segmen"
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
            <option value="ALL">Semua segmen</option>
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

        {/* BREADCRUMB & STATUS */}
        <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs text-slate-500">
              <span className="underline text-[#4338CA]">Monitoring NUFReP</span> /{" "}
              <span className="font-medium text-slate-700">{getBreadcrumbLabel(activeTab)}</span>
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

        {/* PAGE VIEWPORT */}
        <main className="p-6 pt-2 space-y-6 flex-1">
          {/* ================= DASHBOARD ================= */}
          {activeTab === "dashboard" && (
            <>
              {/* Greeting Banner */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80 border-l-4 border-l-[#4338CA]">
                <h1 className="text-lg font-bold text-slate-800">
                  {greetingText}, {currentDisplayName} 👋
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {currentRole} · {todayFormatted}
                </p>

                <div className="flex flex-wrap gap-2.5 mt-3">
                  {totalHpsAmount === 0 && (
                    <button
                      onClick={() => setActiveTab("master")}
                      className="text-xs bg-indigo-50/70 hover:bg-indigo-100/70 text-slate-700 px-3 py-1.5 rounded-lg border border-indigo-200/70 font-medium"
                    >
                      📋 Volume HPS belum diisi, kontraktor belum bisa melapor →
                    </button>
                  )}
                  {(filledContractFieldsCount < 11 || state.planCurve.length === 0) && (
                    <button
                      onClick={() => setActiveTab("master")}
                      className="text-xs bg-indigo-50/70 hover:bg-indigo-100/70 text-slate-700 px-3 py-1.5 rounded-lg border border-indigo-200/70 font-medium"
                    >
                      📁 Info proyek / jadwal rencana belum lengkap →
                    </button>
                  )}
                </div>
              </div>

              <h2 className="text-lg font-bold text-slate-800">
                {latestApprovedWeek === 0 && overallRealizationPercent === 0
                  ? `Belum ada progres disetujui (Laporan minggu ke-${activeReport.week}: ${activeReport.status})`
                  : `Progres ${formatPercent(overallRealizationPercent)} di minggu ke-${latestApprovedWeek}${
                      currentPlanTarget !== null
                        ? `, rencana ${formatPercent(currentPlanTarget)} (${
                            (deviationPercent || 0) >= 0 ? "+" : ""
                          }${(deviationPercent || 0).toFixed(2).replace(".", ",")})`
                        : ""
                    }`}
              </h2>

              {/* Contract Card */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-bold text-slate-800">{state.projectInfo.namaPaket}</h3>
                    <span className="text-[11px] bg-indigo-50 text-[#4338CA] px-2.5 py-0.5 rounded-full font-semibold">
                      {filledContractFieldsCount}/11 data terisi
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveTab("master")}
                    className="text-xs font-semibold border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg"
                  >
                    Ubah
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-xs">
                  <div>
                    <div className="text-slate-400">Nomor kontrak</div>
                    <div className="italic text-slate-600 font-medium mt-0.5">
                      {state.projectInfo.nomorKontrak || "Belum diisi"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Kontraktor pelaksana</div>
                    <div className="italic text-slate-600 font-medium mt-0.5">
                      {state.projectInfo.kontraktorPelaksana || "Belum diisi"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Tanggal SPMK (mulai)</div>
                    <div className="italic text-slate-600 font-medium mt-0.5">
                      {state.projectInfo.tanggalSpmk || "Belum diisi"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Rencana selesai</div>
                    <div className="italic text-slate-600 font-medium mt-0.5">
                      {state.projectInfo.masaPelaksanaan > 0
                        ? `${state.projectInfo.masaPelaksanaan} hari kalender`
                        : "Belum diisi"}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => setShowMoreContract(!showMoreContract)}
                    className="text-xs font-semibold text-[#4338CA] flex items-center gap-1 hover:underline"
                  >
                    {showMoreContract ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                    Lihat detail kontrak lainnya
                  </button>

                  {showMoreContract && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-3 text-xs bg-slate-50 p-4 rounded-lg">
                      <div>
                        <div className="text-slate-400">Tanggal kontrak</div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {state.projectInfo.tanggalKontrak || "Belum diisi"}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Nilai kontrak</div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {state.projectInfo.nilaiKontrak > 0
                            ? formatRupiah(state.projectInfo.nilaiKontrak)
                            : "Belum diisi"}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Konsultan supervisi</div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {state.projectInfo.konsultanSupervisi || "Belum diisi"}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">PPK</div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {state.projectInfo.ppk || "Belum diisi"}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Satker</div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {state.projectInfo.satker || "Belum diisi"}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Sumber dana / TA</div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {state.projectInfo.sumberDana || "Belum diisi"}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="text-slate-400">Lokasi</div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {state.projectInfo.lokasi || "Belum diisi"}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Deviation Card */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                <h3 className="font-bold text-slate-800 text-sm">Deviasi progres</h3>
                {deviationPercent === null ? (
                  <p className="text-xs text-slate-500 mt-2">
                    Deviasi (realisasi – rencana) belum bisa dihitung karena jadwal rencana belum diisi di menu Database proyek.
                  </p>
                ) : (
                  <div className="mt-2 flex items-center gap-4">
                    <span
                      className={`text-xl font-bold ${
                        deviationPercent >= 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {deviationPercent >= 0 ? "+" : ""}
                      {formatPercent(deviationPercent)}
                    </span>
                    <span className="text-xs text-slate-500">
                      (Realisasi {formatPercent(overallRealizationPercent)} vs Rencana Minggu ke-
                      {latestApprovedWeek} {formatPercent(currentPlanTarget || 0)})
                    </span>
                  </div>
                )}
              </div>

              {/* Progress & Value 2-Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Progres pekerjaan</h3>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${overallStatusBadge.cls}`}
                    >
                      {overallStatusBadge.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-50 rounded-lg p-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full border-4 border-indigo-200 flex items-center justify-center text-xs font-bold text-[#4338CA]">
                        {overallRealizationPercent.toFixed(1).replace(".", ",")}%
                      </div>
                      <div className="text-xs text-slate-500">Progres fisik</div>
                    </div>
                    <div className="bg-emerald-50/70 rounded-lg p-3">
                      <div className="text-[11px] text-emerald-700">
                        {currentPlanTarget !== null ? "Rencana" : "Rencana (belum diisi)"}
                      </div>
                      <div className="text-lg font-bold text-slate-800 mt-1">
                        {currentPlanTarget !== null ? formatPercent(currentPlanTarget, 1) : "—"}
                      </div>
                    </div>
                    <div className="bg-indigo-50/70 rounded-lg p-3">
                      <div className="text-[11px] text-[#4338CA]">Minggu disetujui</div>
                      <div className="text-lg font-bold text-slate-800 mt-1">
                        M{latestApprovedWeek}
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-3">
                    {state.projectInfo.tanggalSpmk
                      ? `Mulai SPMK: ${state.projectInfo.tanggalSpmk}.`
                      : "Tanggal SPMK belum diisi."}{" "}
                    Laporan minggu ke-{activeReport.week}: {activeReport.status}.
                  </p>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Nilai pekerjaan</h3>
                    <span className="text-xs text-slate-400 font-semibold">HPS</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-50 rounded-lg p-3">
                      <div className="text-[11px] text-slate-500">Nilai item</div>
                      <div className="text-base font-bold text-slate-800 mt-1">
                        {totalHpsAmount > 0 ? formatMiliar(totalHpsAmount) : "Belum diisi"}
                      </div>
                    </div>
                    <div className="bg-emerald-50/70 rounded-lg p-3">
                      <div className="text-[11px] text-emerald-700">Nilai terealisasi</div>
                      <div className="text-base font-bold text-slate-800 mt-1">
                        {totalHpsAmount > 0
                          ? formatMiliar((overallRealizationPercent / 100) * totalHpsAmount)
                          : "—"}
                      </div>
                    </div>
                    <div className="bg-indigo-50/70 rounded-lg p-3">
                      <div className="text-[11px] text-[#4338CA]">Dalam {SEGMENTS.length} segmen</div>
                      <div className="text-base font-bold text-slate-800 mt-1">
                        {state.hpsItems.length} item
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-3">
                    {totalHpsAmount === 0
                      ? "Volume dan harga satuan HPS belum diisi (menu Database proyek)."
                      : `${filledHpsCount} dari ${state.hpsItems.length} item HPS telah terisi volume & harga.`}
                  </p>
                </div>
              </div>

              {/* Status Segmen, Kendala, Laporan Mingguan 3-Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Status segmen</h3>
                    <button
                      onClick={() => setActiveTab("fisik")}
                      className="text-[11px] text-slate-400 hover:underline"
                    >
                      klik untuk detail
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border-l-4 border-rose-500">
                      <span>Terlambat</span>
                      <span className="font-bold text-rose-600 text-sm">
                        {segmentStats.filter((s) => (s.statusLabel as string) === "Terlambat").length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border-l-4 border-amber-400">
                      <span>Perlu Perhatian</span>
                      <span className="font-bold text-amber-600 text-sm">
                        {segmentStats.filter((s) => s.statusLabel === "Perlu Perhatian").length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border-l-4 border-emerald-500">
                      <span>Aman</span>
                      <span className="font-bold text-emerald-600 text-sm">
                        {segmentStats.filter((s) => s.statusLabel === "Aman").length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border-l-4 border-slate-400">
                      <span>Belum mulai</span>
                      <span className="font-bold text-slate-700 text-sm">
                        {segmentStats.filter((s) => s.statusLabel === "Belum mulai").length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80 border-t-4 border-t-[#4338CA]">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Kendala</h3>
                    <button
                      onClick={() => {
                        setActiveTab("kendala");
                        setShowIssueForm(true);
                      }}
                      className="bg-[#4338CA] hover:bg-indigo-800 text-white font-bold text-xs px-2.5 py-1 rounded-lg"
                    >
                      + Lapor
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border-l-4 border-rose-500">
                      <span>Belum ditindaklanjuti</span>
                      <span className="font-bold text-rose-600 text-sm">
                        {state.issues.filter((i) => i.status === "Belum ditindaklanjuti").length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border-l-4 border-amber-400">
                      <span>Sedang ditindaklanjuti</span>
                      <span className="font-bold text-amber-600 text-sm">
                        {state.issues.filter((i) => i.status === "Sedang ditindaklanjuti").length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border-l-4 border-emerald-500">
                      <span>Selesai</span>
                      <span className="font-bold text-emerald-600 text-sm">
                        {state.issues.filter((i) => i.status === "Selesai").length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-100 p-2.5 rounded-lg border-l-4 border-[#4338CA]">
                      <span className="font-semibold text-slate-700">Total laporan</span>
                      <span className="font-bold text-slate-800 text-sm">
                        {state.issues.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm mb-3">Laporan mingguan</h3>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {(["Draft", "Diajukan", "Diperiksa", "Disetujui"] as const).map((st) => (
                        <span
                          key={st}
                          className={`px-2.5 py-1 rounded font-semibold ${
                            activeReport.status === st
                              ? "bg-[#4338CA] text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {st}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-3">
                      Minggu ke-{activeReport.week}. Kontraktor mengisi volume di tiap segmen.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab("mingguan")}
                    className="w-full mt-4 bg-[#4338CA] hover:bg-indigo-800 text-white font-semibold text-xs py-2.5 rounded-lg"
                  >
                    Buka laporan mingguan
                  </button>
                </div>
              </div>

              {/* Kurva S Proyek */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-bold text-slate-800 text-sm">Kurva S proyek</h3>
                  <button
                    onClick={() => setActiveTab("fisik")}
                    className="text-xs border border-slate-200 px-3 py-1 rounded-lg hover:bg-slate-50"
                  >
                    Perbesar
                  </button>
                </div>
                <CurveChart
                  planCurve={state.planCurve}
                  actualPoints={actualCurvePoints}
                  terminPoints={(() => {
                    const budgetBase = state.projectInfo.nilaiKontrak || totalHpsAmount;
                    let accRp = 0;
                    return state.termins.map((t, idx) => {
                      accRp += Math.max(0, Number(t.cumulativePercent) || 0);
                      const pct = budgetBase > 0 ? Math.min(100, (accRp / budgetBase) * 100) : 0;
                      return { week: (idx + 1) * 10, percent: pct };
                    });
                  })()}
                />
                <p className="text-[11px] text-slate-500 mt-2">
                  {state.planCurve.length === 0
                    ? "Garis rencana belum tampil karena jadwal rencana belum diisi di menu Database proyek. "
                    : ""}
                  Realisasi bertambah satu titik setiap laporan mingguan disetujui PPK.
                </p>
              </div>

              {/* Realisasi Fisik Per Segmen Bar */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/80">
                <h3 className="font-bold text-slate-800 text-sm mb-4">Realisasi fisik per segmen</h3>
                <div className="space-y-3 text-xs">
                  {segmentStats.map((seg) => (
                    <div key={seg.code} className="grid grid-cols-12 items-center gap-3">
                      <div className="col-span-5 sm:col-span-4 text-slate-700 font-medium truncate">
                        {seg.code} · {seg.name}
                      </div>
                      <div className="col-span-5 sm:col-span-7 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#4338CA] h-full rounded-full transition-all"
                          style={{ width: `${Math.min(100, seg.progress)}%` }}
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 text-right font-semibold text-slate-600">
                        {seg.progress.toFixed(1).replace(".", ",")}%
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 mt-4">
                  Panjang batang = progres segmen terhadap nilainya sendiri. Garis putus-putus = rencana minggu berjalan.
                </p>
              </div>
            </>
          )}

          {/* ================= LAPORAN KENDALA ================= */}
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
                    <label className="block font-semibold mb-1">Segmen</label>
                    <select
                      value={newIssue.segmentCode}
                      onChange={(e) => setNewIssue({ ...newIssue, segmentCode: e.target.value })}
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
                        setNewIssue({ ...newIssue, category: e.target.value as IssueReport["category"] })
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
                    <label className="block font-semibold mb-1">Uraian Kendala di Lapangan</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Misal: Utilitas pipa PDAM melintang di trase Kali Kedurus..."
                        value={newIssue.description}
                        onChange={(e) => setNewIssue({ ...newIssue, description: e.target.value })}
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
                              `melaporkan kendala (${created.category}) pada segmen ${created.segmentCode}`,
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
                      <th className="p-3">Segmen & Item</th>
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
                                  <span className="font-bold text-[#4338CA]">[{iss.category}]</span>{" "}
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
                                  <option value="Belum ditindaklanjuti">Belum ditindaklanjuti</option>
                                  <option value="Sedang ditindaklanjuti">Sedang ditindaklanjuti</option>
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
                                        `mengubah status kendala segmen ${iss.segmentCode} menjadi ${st}`,
                                        prev
                                      ),
                                    }));
                                  }}
                                  className="border border-slate-300 rounded px-2 py-1 bg-white"
                                >
                                  <option value="Belum ditindaklanjuti">Belum ditindaklanjuti</option>
                                  <option value="Sedang ditindaklanjuti">Sedang ditindaklanjuti</option>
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
                                          `mengedit laporan kendala segmen ${editIssueDraft.segmentCode}`,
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
                                          `menghapus laporan kendala pada segmen ${iss.segmentCode}`,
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

          {/* ================= LAPORAN MINGGUAN ================= */}
          {activeTab === "mingguan" && (() => {
            const canEditWeeklyDraft =
              (currentRole === "Kontraktor" || currentRole === "Admin Sistem") &&
              activeReport.status === "Draft";

            return (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-800">
                      Laporan mingguan ke-{activeReport.week} (
                      {state.projectInfo.tanggalSpmk || "tanggal SPMK belum diisi"})
                    </h2>
                    <select
                      value={selectedWeek}
                      onChange={(e) => setSelectedWeek(Number(e.target.value))}
                      className="border border-slate-300 rounded-lg px-2.5 py-1 text-xs bg-white"
                    >
                      {state.weeklyReports.map((r) => (
                        <option key={r.week} value={r.week}>
                          Minggu ke-{r.week} ({r.status})
                        </option>
                      ))}
                    </select>
                    {canEditWeeklyDraft && state.weeklyReports.length > 1 && (
                      <button
                        onClick={() => {
                          if (!confirm(`Hapus laporan minggu ke-${activeReport.week}?`)) return;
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
                    {(["Draft", "Diajukan", "Diperiksa", "Disetujui"] as const).map((st) => (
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
                    ))}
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
                    {(currentRole === "Konsultan Supervisi" || currentRole === "Admin Sistem") &&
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

                {totalHpsAmount === 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900">
                    <strong>Volume belum bisa diisi: volume HPS semua item masih kosong (0).</strong> Isi volume di{" "}
                    <button
                      onClick={() => setActiveTab("master")}
                      className="bg-white border border-amber-300 font-semibold px-2.5 py-1 rounded ml-1"
                    >
                      Database proyek → Item pekerjaan (HPS)
                    </button>
                    .
                  </div>
                )}

                <p className="text-xs text-slate-500">
                  Anda masuk sebagai <strong>{currentRole}</strong>. Isian hanya bisa diubah kontraktor saat status Draft.
                </p>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3">Kode</th>
                        <th className="p-3">Segmen</th>
                        <th className="p-3 text-right">Progres s.d. Minggu Lalu</th>
                        <th className="p-3 text-center">Item Diisi</th>
                        <th className="p-3 text-right">Tambahan Minggu Ini</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SEGMENTS.map((seg) => {
                        const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
                        const filledSegItems = segItems.filter((it) => it.volume > 0);
                        const segTotalRp = segItems.reduce((s, it) => s + it.volume * it.unitPrice, 0);

                        let prevRp = 0;
                        let thisWeekRp = 0;
                        let inputCount = 0;

                        for (const it of segItems) {
                          const prevVol = getCumulativeVolumeForItem(it.id, activeReport.week - 1, false);
                          const currVol = activeReport.volumes[it.id] || 0;
                          if (currVol > 0) inputCount++;
                          prevRp += Math.min(it.volume, prevVol) * it.unitPrice;
                          thisWeekRp += currVol * it.unitPrice;
                        }

                        const prevPct = segTotalRp > 0 ? (prevRp / segTotalRp) * 100 : 0;
                        const addPct = segTotalRp > 0 ? (thisWeekRp / segTotalRp) * 100 : 0;

                        return (
                          <React.Fragment key={seg.code}>
                            <tr className="border-b border-slate-100 hover:bg-slate-50/70">
                              <td className="p-3 font-semibold text-slate-600">{seg.code}</td>
                              <td className="p-3 font-medium text-slate-800">{seg.name}</td>
                              <td className="p-3 text-right">{formatPercent(prevPct)}</td>
                              <td className="p-3 text-center">
                                {inputCount}/{filledSegItems.length}
                              </td>
                              <td className="p-3 text-right text-emerald-600 font-medium">
                                +{formatPercent(addPct)}
                              </td>
                              <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  onClick={() =>
                                    setInspectSegment(inspectSegment === seg.code ? null : seg.code)
                                  }
                                  className="border border-slate-200 hover:bg-white px-2.5 py-1 rounded-lg font-medium inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  {inspectSegment === seg.code ? "Tutup item" : "Edit item"}
                                </button>
                                {canEditWeeklyDraft && inputCount > 0 && (
                                  <button
                                    onClick={() => {
                                      if (
                                        !confirm(
                                          `Hapus/kosongkan volume minggu ini pada segmen ${seg.code}?`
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
                                          `mengosongkan isian volume minggu ke-${activeReport.week} segmen ${seg.code}`,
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
                                <td colSpan={6} className="bg-slate-50 p-4 border-b border-slate-200">
                                  <div className="text-xs font-bold mb-2 text-slate-700">
                                    Daftar Item Segmen {seg.code} · {seg.name}
                                  </div>
                                  <table className="w-full text-xs bg-white border border-slate-200 rounded-lg">
                                    <thead className="bg-slate-100 text-slate-600">
                                      <tr>
                                        <th className="p-2">Kode</th>
                                        <th className="p-2">Uraian Pekerjaan</th>
                                        <th className="p-2 text-right">Vol HPS</th>
                                        <th className="p-2">Sat</th>
                                        <th className="p-2 text-right">s.d. Minggu Lalu</th>
                                        <th className="p-2 text-right">Volume Minggu Ini</th>
                                        {canEditWeeklyDraft && <th className="p-2 text-center">Aksi</th>}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {segItems.map((it) => {
                                        const prevVol = getCumulativeVolumeForItem(
                                          it.id,
                                          activeReport.week - 1,
                                          false
                                        );
                                        const canEdit = canEditWeeklyDraft && it.volume > 0;
                                        const currVal = activeReport.volumes[it.id] || 0;
                                        return (
                                          <tr key={it.id} className="border-t border-slate-100">
                                            <td className="p-2 font-mono">{it.code}</td>
                                            <td className="p-2">{it.description}</td>
                                            <td className="p-2 text-right">{it.volume}</td>
                                            <td className="p-2">{it.unit}</td>
                                            <td className="p-2 text-right">{prevVol}</td>
                                            <td className="p-2 text-right">
                                              {canEdit ? (
                                                <input
                                                  type="number"
                                                  step="0.01"
                                                  min="0"
                                                  value={activeReport.volumes[it.id] || ""}
                                                  onChange={(e) =>
                                                    handleUpdateWeeklyVolume(
                                                      it.id,
                                                      Number(e.target.value) || 0
                                                    )
                                                  }
                                                  className="w-24 border border-slate-300 rounded px-2 py-1 text-right"
                                                />
                                              ) : (
                                                <span className="text-slate-400">
                                                  {it.volume === 0 ? "HPS 0" : currVal}
                                                </span>
                                              )}
                                            </td>
                                            {canEditWeeklyDraft && (
                                              <td className="p-2 text-center">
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
                                      })}
                                    </tbody>
                                  </table>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}

                      <tr className="bg-slate-50 font-bold text-slate-800 border-t-2 border-slate-200">
                        <td className="p-3" />
                        <td className="p-3">Total proyek</td>
                        <td className="p-3 text-right">{formatPercent(overallRealizationPercent)}</td>
                        <td className="p-3 text-center">
                          {Object.values(activeReport.volumes).filter((v) => v > 0).length}
                        </td>
                        <td className="p-3 text-right">
                          +0,000% → {formatPercent(overallRealizationPercent)}
                        </td>
                        <td className="p-3 text-right text-[11px] font-normal text-slate-500">
                          rencana 100,00%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="pt-2">
                  <h3 className="font-bold text-sm text-slate-800">Riwayat persetujuan</h3>
                  <ul className="list-disc list-inside text-xs text-slate-500 mt-1">
                    {approvedWeeks.length === 0 ? (
                      <li>Belum ada.</li>
                    ) : (
                      approvedWeeks.map((w) => (
                        <li key={w.week}>Minggu ke-{w.week} telah disetujui oleh PPK.</li>
                      ))
                    )}
                  </ul>
                </div>
              </div>
            );
          })()}

          {/* ================= REALISASI FISIK ================= */}
          {activeTab === "fisik" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
              <h2 className="text-lg font-bold text-slate-800">Realisasi fisik per segmen</h2>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                    <tr>
                      <th className="p-3">Kode</th>
                      <th className="p-3">Segmen</th>
                      <th className="p-3 text-right">Nilai (Rp)</th>
                      <th className="p-3 text-right">Bobot</th>
                      <th className="p-3 text-right">Realisasi Fisik</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Kendala</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {segmentStats.map((seg) => (
                      <tr key={seg.code} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-semibold">{seg.code}</td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800">{seg.name}</div>
                          <div className="text-[11px] text-slate-400">{seg.itemCount} item</div>
                        </td>
                        <td className="p-3 text-right">{formatRupiah(seg.totalRp)}</td>
                        <td className="p-3 text-right">{formatPercent(seg.weight)}</td>
                        <td className="p-3 text-right font-bold">{formatPercent(seg.progress)}</td>
                        <td className="p-3 text-center">
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                            {seg.statusLabel}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {seg.openIssues > 0 ? `${seg.openIssues} aktif` : "–"}
                        </td>
                        <td className="p-3 text-right space-x-1.5">
                          <button
                            onClick={() => setActiveTab("dashboard")}
                            className="border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-white"
                          >
                            Kurva S
                          </button>
                          <button
                            onClick={() => {
                              setInspectSegment(seg.code);
                              setActiveTab("mingguan");
                            }}
                            className="border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-white"
                          >
                            Item
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= PROYEKSI ANGGARAN ================= */}
          {activeTab === "prognosis" && (() => {
            const canEditBudget =
              currentRole === "PPK" || currentRole === "Admin Sistem";

            const contractBudget =
              state.projectInfo.nilaiKontrak > 0
                ? state.projectInfo.nilaiKontrak
                : totalHpsAmount;
            const realizedBudget = (overallRealizationPercent / 100) * contractBudget;
            const remainingBudget = Math.max(0, contractBudget - realizedBudget);

            const parseMoneyInput = (raw: string | number) => {
              const cleaned = String(raw ?? "").replace(/[^\d]/g, "");
              return Number(cleaned) || 0;
            };

            let runningRp = 0;
            const enrichedTermins = state.termins.map((t) => {
              const amountRp = Math.max(0, Number(t.cumulativePercent) || 0);
              runningRp += amountRp;
              const sharePct = contractBudget > 0 ? (amountRp / contractBudget) * 100 : 0;
              const cumPct = contractBudget > 0 ? (runningRp / contractBudget) * 100 : 0;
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
            const diffVsContractRp = totalPlannedRp - contractBudget;

            return (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-5">
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Proyeksi anggaran</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Input langsung <strong>jumlah uang (Rp)</strong> per tahap pencairan; persentase (%) dihitung otomatis oleh sistem. Pengisian &amp; perubahan hanya untuk <strong>PPK</strong> dan <strong>Admin Sistem</strong>.
                    </p>
                  </div>
                  {canEditBudget && state.termins.length > 0 && (
                    <button
                      onClick={() => {
                        if (!confirm("Hapus semua daftar rencana pencairan?")) return;
                        saveState((prev) => ({
                          ...prev,
                          termins: [],
                          logs: addLog("mengosongkan semua rencana pencairan termin", prev),
                        }));
                      }}
                      className="text-xs text-rose-600 border border-rose-200 hover:bg-rose-50 font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus Semua
                    </button>
                  )}
                </div>

                {/* Ringkasan Anggaran */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                    <div className="text-slate-500">Pagu / Nilai Kontrak</div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {contractBudget > 0 ? formatRupiah(contractBudget) : "Belum diisi"}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {state.projectInfo.nilaiKontrak > 0
                        ? "Sumber: Nilai kontrak"
                        : totalHpsAmount > 0
                        ? "Sumber: Total HPS"
                        : "Isi di menu Database proyek"}
                    </div>
                  </div>

                  <div className="bg-indigo-50/70 border border-indigo-200/70 rounded-xl p-3.5">
                    <div className="text-[#4338CA] font-medium">Total Rencana Cair (Rp)</div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatRupiah(totalPlannedRp)}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Setara <strong>{formatPercent(totalPlannedPct, 1)}</strong> anggaran
                    </div>
                  </div>

                  <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3.5">
                    <div className="text-emerald-700 font-medium">Nilai Fisik Terealisasi</div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatRupiah(realizedBudget)}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Progres {formatPercent(overallRealizationPercent)}
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                    <div className="text-slate-500">Sisa Anggaran Fisik</div>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatRupiah(remainingBudget)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {contractBudget > 0
                        ? `Selisih rencana: ${
                            diffVsContractRp >= 0 ? "+" : "-"
                          }${formatRupiah(Math.abs(diffVsContractRp))}`
                        : "Menunggu nilai kontrak"}
                    </div>
                  </div>
                </div>

                {/* Form Input Langsung Nominal Rupiah */}
                {canEditBudget ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="text-xs font-bold text-slate-700">
                      Tambah Tahap Pencairan (Input Rupiah)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] text-slate-500 mb-1">Nama Tahap</label>
                        <input
                          type="text"
                          placeholder="Mis. Termin 1"
                          value={newTermin.stageName}
                          onChange={(e) => setNewTermin({ ...newTermin, stageName: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-500 mb-1">Tanggal Rencana</label>
                        <input
                          type="date"
                          value={newTermin.targetDate}
                          onChange={(e) => setNewTermin({ ...newTermin, targetDate: e.target.value })}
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
                                newTermin.stageName.trim() || `Termin ${state.termins.length + 1}`,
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
                    <div className="text-[11px] text-slate-500">
                      Porsi otomatis:{" "}
                      <strong>
                        {contractBudget > 0
                          ? formatPercent(
                              ((Number(newTermin.cumulativePercent) || 0) / contractBudget) * 100
                            )
                          : "0,00%"}
                      </strong>{" "}
                      dari pagu/kontrak.
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600">
                    Anda masuk sebagai <strong>{currentRole}</strong> (mode lihat saja). Pengisian dan perubahan rencana pencairan hanya dilakukan oleh <strong>PPK</strong> atau <strong>Admin Sistem</strong>.
                  </div>
                )}

                {/* Tabel Rencana Pencairan */}
                {enrichedTermins.length === 0 ? (
                  <div className="border border-dashed border-slate-300 rounded-xl p-6 text-center text-xs text-slate-500">
                    {canEditBudget ? (
                      <>
                        Belum ada tahap pencairan. Silakan isi <strong>Nama Tahap</strong>,{" "}
                        <strong>Tanggal</strong>, dan <strong>Jumlah Uang (Rp)</strong> di atas lalu klik{" "}
                        <strong>+ Tambah</strong>.
                      </>
                    ) : (
                      "Belum ada rencana pencairan yang diisi oleh PPK atau Admin Sistem."
                    )}
                  </div>
                ) : (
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
                          <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                            <td className="p-2">
                              {canEditBudget ? (
                                <input
                                  type="text"
                                  value={t.stageName}
                                  onChange={(e) =>
                                    saveState((prev) => ({
                                      ...prev,
                                      termins: prev.termins.map((x) =>
                                        x.id === t.id ? { ...x, stageName: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  className="w-full min-w-[140px] border border-slate-200 focus:border-[#4338CA] rounded px-2 py-1 font-medium"
                                />
                              ) : (
                                <span className="font-medium">{t.stageName}</span>
                              )}
                            </td>
                            <td className="p-2">
                              {canEditBudget ? (
                                <input
                                  type="date"
                                  value={t.targetDate || ""}
                                  onChange={(e) =>
                                    saveState((prev) => ({
                                      ...prev,
                                      termins: prev.termins.map((x) =>
                                        x.id === t.id ? { ...x, targetDate: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  className="border border-slate-200 focus:border-[#4338CA] rounded px-2 py-1"
                                />
                              ) : (
                                t.targetDate || "-"
                              )}
                            </td>
                            <td className="p-2 text-right">
                              {canEditBudget ? (
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={t.amountRp.toLocaleString("id-ID")}
                                  onChange={(e) => {
                                    const nextRp = parseMoneyInput(e.target.value);
                                    saveState((prev) => ({
                                      ...prev,
                                      termins: prev.termins.map((x) =>
                                        x.id === t.id ? { ...x, cumulativePercent: nextRp } : x
                                      ),
                                    }))
                                  }}
                                  className="w-36 border border-slate-200 focus:border-[#4338CA] rounded px-2 py-1 text-right font-bold text-slate-900"
                                />
                              ) : (
                                <span className="font-bold text-slate-900">
                                  {formatRupiah(t.amountRp)}
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-right font-semibold text-slate-800">
                              {formatRupiah(t.runningRp)}
                            </td>
                            <td className="p-2.5 text-right text-slate-600">
                              {formatPercent(t.sharePct)}
                            </td>
                            <td className="p-2.5 text-right font-bold text-[#4338CA]">
                              {formatPercent(t.cumPct)}
                            </td>
                            {canEditBudget && (
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => {
                                    if (!confirm(`Hapus tahap pencairan ${t.stageName}?`)) return;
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

          {/* ================= REKAPITULASI & RIWAYAT ================= */}
          {activeTab === "rekap" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Rekapitulasi & riwayat</h2>
                  <p className="text-xs text-slate-500">
                    Rekap per segmen, riwayat laporan mingguan, dan log aktivitas.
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

              <div>
                <h3 className="font-bold text-sm text-slate-800 mb-3">Rekap per segmen</h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3">Kode</th>
                        <th className="p-3">Segmen</th>
                        <th className="p-3 text-right">Nilai HPS (Rp)</th>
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
                        <td className="p-3 text-right">{formatRupiah(totalHpsAmount)}</td>
                        <td className="p-3 text-right">100,00%</td>
                        <td className="p-3 text-right">{formatPercent(overallRealizationPercent)}</td>
                        <td className="p-3 text-right">{formatPercent(overallRealizationPercent)}</td>
                        <td className="p-3" />
                      </tr>
                    </tbody>
                  </table>
                </div>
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

          {/* ================= MANAJEMEN PENGGUNA ================= */}
          {activeTab === "pengguna" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Manajemen pengguna</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Kontraktor mengisi, konsultan supervisi memeriksa, PPK menyetujui, pimpinan memantau. Akun baru dibuat di Supabase (Authentication → Users) dengan format username@nufrep.local.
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
                        PPK: "Setujui laporan, prognosis, atur peran",
                        Pimpinan: "Lihat semua",
                        "Admin Sistem": "Kelola akun dan peran, lihat semua",
                      };
                      const canEditUser = currentRole === "Admin Sistem" || currentRole === "PPK";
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
                                className="w-full min-w-[180px] bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#4338CA] rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                              />
                            ) : (
                              <span className="font-semibold text-slate-800">{u.name}</span>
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
                              <option value="Konsultan Supervisi">Konsultan Supervisi</option>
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
                            <button
                              onClick={() =>
                                alert(
                                  `Pengaturan kata sandi untuk ${u.username} dikelola melalui Supabase Authentication.`
                                )
                              }
                              className="border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg font-medium"
                            >
                              {isSelf ? "Ganti password" : "Reset password"}
                            </button>
                            {canEditUser && !isSelf && state.users.length > 1 && (
                              <button
                                onClick={() => {
                                  if (!confirm(`Hapus pengguna ${u.name} (${u.username}) dari daftar?`))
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

          {/* ================= DATABASE PROYEK ================= */}
          {activeTab === "master" && (
            <div className="space-y-6">
              {/* 1. Info Proyek */}
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Database proyek</h2>
                  <p className="text-xs text-slate-500">
                    Data induk proyek, jadwal rencana (Kurva S), dan HPS. Perubahan tersimpan otomatis ke database.
                  </p>
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-bold text-sm text-slate-800 mb-3">Info proyek</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-500 mb-1">Nama paket</label>
                      <input
                        type="text"
                        value={state.projectInfo.namaPaket}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, namaPaket: e.target.value },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Nomor kontrak</label>
                      <input
                        type="text"
                        placeholder="Misal: HK.02.03/Ao/Bbws8.6/..."
                        value={state.projectInfo.nomorKontrak}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, nomorKontrak: e.target.value },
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
                            projectInfo: { ...prev.projectInfo, tanggalKontrak: e.target.value },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Nilai kontrak (Rp)</label>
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
                      <label className="block text-slate-500 mb-1">Kontraktor pelaksana</label>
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
                      <label className="block text-slate-500 mb-1">Konsultan supervisi</label>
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
                            projectInfo: { ...prev.projectInfo, satker: e.target.value },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Sumber dana / TA</label>
                      <input
                        type="text"
                        value={state.projectInfo.sumberDana}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, sumberDana: e.target.value },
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
                            projectInfo: { ...prev.projectInfo, lokasi: e.target.value },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Tanggal SPMK (mulai)</label>
                      <input
                        type="date"
                        value={state.projectInfo.tanggalSpmk}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, tanggalSpmk: e.target.value },
                          }))
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Masa pelaksanaan (hari kalender)</label>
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
              </div>

              {/* 2. Jadwal Rencana (Kurva S) */}
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-800">Jadwal rencana (Kurva S)</h3>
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
                  rows={5}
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
                        logs: addLog(`memperbarui jadwal rencana (${parsed.length} minggu)`, prev),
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

              {/* 3. Item Pekerjaan (HPS) */}
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200/80 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-800">
                      Item pekerjaan (HPS) ({state.hpsItems.length} item)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Total nilai HPS: <strong>{formatRupiah(totalHpsAmount)}</strong>. Uraian dan satuan baku sesuai RAB/HPS; isi volume dan harga satuan.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      onClick={handleDownloadHpsTemplate}
                      className="border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg font-medium"
                    >
                      Unduh template Excel
                    </button>
                    <label className="border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg font-medium cursor-pointer">
                      Impor Excel
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleImportHpsExcel}
                        className="hidden"
                      />
                    </label>
                    <button
                      onClick={() => setEditingHps(!editingHps)}
                      className="bg-[#4338CA] hover:bg-indigo-800 text-white px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1"
                    >
                      {editingHps ? (
                        <>
                          <Save className="w-3.5 h-3.5" /> Selesai Edit
                        </>
                      ) : (
                        <>
                          <Edit3 className="w-3.5 h-3.5" /> Edit volume & harga
                        </>
                      )}
                    </button>
                    {filledHpsCount > 0 && (
                      <button
                        onClick={() => {
                          if (!confirm("Hapus/reset seluruh volume & harga satuan item HPS menjadi 0?"))
                            return;
                          saveState((prev) => ({
                            ...prev,
                            hpsItems: prev.hpsItems.map((x) => ({
                              ...x,
                              volume: 0,
                              unitPrice: 0,
                            })),
                            logs: addLog("mereset/menghapus seluruh volume & harga satuan HPS", prev),
                          }));
                        }}
                        className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Reset HPS
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Cari kode, uraian, atau AHSP..."
                  value={hpsSearch}
                  onChange={(e) => setHpsSearch(e.target.value)}
                  className="w-full max-w-sm border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />

                <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[460px]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="p-2.5">Kode</th>
                        <th className="p-2.5">Uraian Pekerjaan</th>
                        <th className="p-2.5">Sat</th>
                        <th className="p-2.5 text-right">Volume</th>
                        <th className="p-2.5 text-right">Harga Satuan (Rp)</th>
                        <th className="p-2.5 text-right">Jumlah (Rp)</th>
                        <th className="p-2.5">AHSP</th>
                        <th className="p-2.5 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.hpsItems
                        .filter(
                          (it) =>
                            !hpsSearch.trim() ||
                            it.code.toLowerCase().includes(hpsSearch.toLowerCase()) ||
                            it.description.toLowerCase().includes(hpsSearch.toLowerCase()) ||
                            (it.ahsp || "").toLowerCase().includes(hpsSearch.toLowerCase())
                        )
                        .map((it) => {
                          const hasValues = it.volume > 0 || it.unitPrice > 0;
                          return (
                            <tr key={it.id} className="border-b border-slate-100 hover:bg-slate-50">
                              <td className="p-2.5 font-mono font-semibold">{it.code}</td>
                              <td className="p-2.5">{it.description}</td>
                              <td className="p-2.5">{it.unit}</td>
                              <td className="p-2.5 text-right">
                                {editingHps ? (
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
                                  it.volume
                                )}
                              </td>
                              <td className="p-2.5 text-right">
                                {editingHps ? (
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
                              <td className="p-2.5 text-slate-400">{it.ahsp || "-"}</td>
                              <td className="p-2.5 text-center whitespace-nowrap">
                                <button
                                  onClick={() => setEditingHps(true)}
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
                                          x.id === it.id ? { ...x, volume: 0, unitPrice: 0 } : x
                                        ),
                                        logs: addLog(
                                          `menghapus volume & harga item HPS ${it.code}`,
                                          prev
                                        ),
                                      }));
                                    }}
                                    className="border border-rose-200 hover:bg-rose-50 text-rose-600 px-2 py-1 rounded font-medium inline-flex items-center gap-1"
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
