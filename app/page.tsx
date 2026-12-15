"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  LayoutDashboard,
  AlertTriangle,
  Camera,
  ClipboardCheck,
  BarChart3,
  Wallet,
  History,
  Users,
  Database,
  LogOut,
  Download,
  Printer,
  Upload,
  Plus,
  Lock,
  Unlock,
  Search,
  MapPin,
  Edit3,
  Save,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  LocateFixed,
} from "lucide-react";
import { INITIAL_STATE, SEGMENTS } from "@/lib/initialData";
import {
  NufrepAppState,
  UserRole,
  IssueReport,
  PhotoReport,
  TerminPlan,
} from "@/lib/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import CurveChart from "@/components/CurveChart";

type MenuTab =
  | "dashboard"
  | "kendala"
  | "foto"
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

export default function MonitoringNufrepApp() {
  // Auth states
  const [authChecking, setAuthChecking] = useState(true);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [loginInput, setLoginInput] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // App state
  const [state, setState] = useState<NufrepAppState>(INITIAL_STATE);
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

  // Issue form states
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [newIssue, setNewIssue] = useState({
    segmentCode: "C.1",
    itemCode: "",
    category: "Hambatan" as IssueReport["category"],
    description: "",
  });

  // Photo form states
  const [newPhoto, setNewPhoto] = useState({
    segmentCode: "C.1",
    stage: "Awal (0%)" as PhotoReport["stage"],
    caption: "",
    lat: -7.3168,
    lng: 112.6975,
    imageDataUrl: "",
  });
  const [photoUploading, setPhotoUploading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Termin form states
  const [newTermin, setNewTermin] = useState({
    stageName: "Termin 1 (Uang Muka / Tahap I)",
    targetDate: "",
    cumulativePercent: 20,
  });

  // 1. Check Supabase Auth Session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user?.email ?? null);
      setAuthChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user?.email ?? null);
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
              projectInfo: { ...INITIAL_STATE.projectInfo, ...(data.project_info || {}) },
              planCurve: data.plan_curve || [],
              hpsLocked: Boolean(data.hps_locked),
              hpsItems: data.hps_items?.length ? data.hps_items : INITIAL_STATE.hpsItems,
              weeklyReports: data.weekly_reports?.length
                ? data.weekly_reports
                : INITIAL_STATE.weeklyReports,
              issues: data.issues || [],
              photos: data.photos || [],
              termins: data.termins || [],
              users: data.users?.length ? data.users : INITIAL_STATE.users,
              logs: data.logs?.length ? data.logs : INITIAL_STATE.logs,
            };
            setState(merged);
            setPlanText(merged.planCurve.join("\n"));
            setIsConnected(true);
            setLoaded(true);
            return;
          } else {
            await supabase.from("nufrep_state").upsert({
              id: "default_project",
              project_info: INITIAL_STATE.projectInfo,
              plan_curve: INITIAL_STATE.planCurve,
              hps_locked: INITIAL_STATE.hpsLocked,
              hps_items: INITIAL_STATE.hpsItems,
              weekly_reports: INITIAL_STATE.weeklyReports,
              issues: INITIAL_STATE.issues,
              photos: INITIAL_STATE.photos,
              termins: INITIAL_STATE.termins,
              users: INITIAL_STATE.users,
              logs: INITIAL_STATE.logs,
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
  }, [sessionEmail]);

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

    const { error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: loginPassword,
    });
    setLoginLoading(false);
    if (error) {
      setLoginError("Username atau kata sandi tidak sesuai.");
    }
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSessionEmail(null);
    setLoaded(false);
  };

  // Photo File Compression & Selection Handler
  const handleSelectPhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 1000;
        const scale = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.75);
          setNewPhoto((prev) => ({ ...prev, imageDataUrl: compressedDataUrl }));
        }
        setPhotoUploading(false);
      };
      img.onerror = () => {
        setPhotoUploading(false);
        alert("Gagal membaca file gambar. Pilih format JPG/PNG.");
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Browser GPS Handler
  const handleGetCurrentGps = () => {
    if (!navigator.geolocation) {
      alert("Peramban/perangkat Anda tidak mendukung fitur GPS otomatis.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNewPhoto((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }));
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
        alert("Tidak dapat mengambil lokasi GPS. Pastikan izin lokasi diaktifkan di browser.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Excel Handlers (Format sesuai HPS Sistem Monitoring NUFReP & Template jadwal rencana NUFReP)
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

  const handleExportAllData = () => {
    const wb = XLSX.utils.book_new();
    const hpsRows = state.hpsItems.map((it) => ({
      Kode: it.code,
      Segmen: it.segmentCode,
      Uraian: it.description,
      Satuan: it.unit,
      Volume: it.volume,
      "Harga Satuan (Rp)": it.unitPrice,
      "Jumlah (Rp)": it.volume * it.unitPrice,
      "Kode analisa": it.ahsp || "",
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(hpsRows), "HPS");

    const segRows = segmentStats.map((s) => ({
      Kode: s.code,
      Segmen: s.name,
      Nilai_Rp: s.totalRp,
      Bobot_Persen: s.weight.toFixed(2),
      Realisasi_Persen: s.progress.toFixed(2),
      Status: s.statusLabel,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(segRows), "Realisasi_Segmen");
    XLSX.writeFile(wb, `Ekspor_Monitoring_NUFReP_${selectedYear}.xlsx`);
  };

  // ---------------- CETAK PDF RESMI SESUAI FORMAT LAPORAN PROGRES MINGGUAN ----------------
  const handlePrintOfficialReport = (targetWeekNumber?: number) => {
    const reportWeek =
      typeof targetWeekNumber === "number" ? targetWeekNumber : latestApprovedWeek;

    saveState((prev) => ({
      ...prev,
      logs: addLog(`mencetak laporan progres minggu ke-${reportWeek}`, prev),
    }));

    // Hitung realisasi sampai targetWeekNumber (atau minggu disetujui terakhir)
    const effectiveWeekForCalc = reportWeek > 0 ? reportWeek : latestApprovedWeek;
    let totalRealizedRp = 0;
    const computedSegments = SEGMENTS.map((seg) => {
      const segItems = state.hpsItems.filter((it) => it.segmentCode === seg.code);
      const segTotalRp = segItems.reduce((s, it) => s + it.volume * it.unitPrice, 0);
      const weight = totalHpsAmount > 0 ? (segTotalRp / totalHpsAmount) * 100 : 0;

      let segRealizedRp = 0;
      for (const it of segItems) {
        // Jika mencetak minggu yang sedang dipilih dan belum disetujui, hitung kumulatif s.d. minggu tsb (termasuk draft)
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

    // SVG Kurva S untuk cetak PDF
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
    const actualPolyline = `<polyline fill="none" stroke="#13294B" stroke-width="2.5" points="${actualPtsList.join(
      " "
    )}" /><circle cx="${lastActualPt[0]}" cy="${lastActualPt[1]}" r="4.5" fill="#13294B" /><text x="${
      Number(lastActualPt[0]) + 8
    }" y="${
      Number(lastActualPt[1]) - 6
    }" font-size="11" font-weight="bold" fill="#13294B">${formatPercent(overallRealPct)}</text>`;

    let terminPolyline = "";
    if (state.termins.length > 0) {
      const tPts = [`${getX(0)},${getY(0)}`];
      state.termins.forEach((t, idx) => {
        tPts.push(`${getX((idx + 1) * 10)},${getY(t.cumulativePercent)}`);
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
            border-bottom: 3px solid #13294B;
            padding-bottom: 10px;
            margin-bottom: 14px;
          }
          .kop-text {
            flex: 1;
          }
          .kop-kementerian {
            font-size: 13px;
            font-weight: 800;
            color: #13294B;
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
            color: #13294B;
            text-transform: uppercase;
            margin: 0;
          }
          .report-subtitle {
            font-size: 10.5px;
            color: #64748B;
            margin-top: 2px;
          }
          .section-bar {
            background-color: #13294B;
            color: #FFFFFF;
            font-weight: 700;
            font-size: 11px;
            padding: 5px 10px;
            margin-top: 12px;
            margin-bottom: 6px;
            border-left: 4px solid #FDB913;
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
            color: #13294B;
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
            Garis putus-putus biru = rencana &nbsp;·&nbsp; garis biru tua = realisasi &nbsp;·&nbsp; garis hijau = rencana pencairan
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

        <div class="section-bar">F. Laporan Foto</div>
        <p style="font-size:10.5px; color:#334155; margin:6px 0 0 0;">
          ${state.photos.length} foto tercatat; ${
      state.photos.length
    } foto dalam 7 hari terakhir. Rincian foto dan titik lokasi dapat dilihat di aplikasi.
        </p>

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
      <div className="min-h-screen flex items-center justify-center bg-[#13294B] text-white text-sm">
        Memeriksa sesi autentikasi...
      </div>
    );
  }

  if (!sessionEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#13294B] via-[#1a3663] to-[#0e1f3a] p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-[#13294B] p-6 text-white border-b-4 border-[#FDB913]">
            <div className="flex items-center gap-3">
              <PuLogoIcon className="w-11 h-11" />
              <div>
                <div className="font-bold text-lg leading-tight">Monitoring NUFReP</div>
                <div className="text-xs text-slate-300">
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
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:outline-none focus:border-[#13294B]"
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
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 focus:outline-none focus:border-[#13294B]"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-[#13294B] hover:bg-slate-800 text-white font-bold text-xs py-3 rounded-lg transition flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#FDB913]" />
              {loginLoading ? "Memverifikasi akun..." : "Masuk Sistem"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] text-slate-600 text-sm">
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

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F4F6F9]">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-[#13294B] text-white flex flex-col shrink-0 no-print">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <PuLogoIcon className="w-10 h-10" />
            <div>
              <div className="font-bold text-lg leading-tight tracking-tight">Monitoring</div>
              <div className="font-bold text-lg leading-tight text-[#FDB913]">NUFReP</div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/10">
            <div className="font-semibold text-sm">{currentDisplayName}</div>
            <div className="text-xs text-slate-300">{currentRole}</div>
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
              <SidebarBtn
                active={activeTab === "foto"}
                onClick={() => setActiveTab("foto")}
                icon={<Camera className="w-4 h-4" />}
                label="Laporan foto"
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
                label="Laporan mingguan"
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
                label="Prognosis keuangan"
              />
              <SidebarBtn
                active={activeTab === "rekap"}
                onClick={() => setActiveTab("rekap")}
                icon={<History className="w-4 h-4" />}
                label="Rekapitulasi & riwayat"
              />
            </div>
          </div>

          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Master data
            </div>
            <div className="space-y-1">
              <SidebarBtn
                active={activeTab === "pengguna"}
                onClick={() => setActiveTab("pengguna")}
                icon={<Users className="w-4 h-4" />}
                label="Manajemen pengguna"
              />
              <SidebarBtn
                active={activeTab === "master"}
                onClick={() => setActiveTab("master")}
                icon={<Database className="w-4 h-4" />}
                label="Master data"
              />
            </div>
          </div>

          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Pengaturan umum
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-slate-200 hover:bg-white/10 transition"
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
        <header className="bg-[#13294B] text-white px-4 py-3 flex flex-wrap items-center gap-2.5 border-b border-white/10 no-print">
          <span className="text-xs font-semibold text-slate-300 mr-1">Filter</span>
          <select className="bg-white text-slate-800 text-xs font-medium rounded-lg px-3 py-2 max-w-[220px] truncate">
            <option>{state.projectInfo.namaPaket}</option>
          </select>

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari pekerjaan / segmen"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white text-slate-800 text-xs rounded-lg pl-8 pr-3 py-2 focus:outline-none"
            />
          </div>

          <select
            value={selectedSegment}
            onChange={(e) => setSelectedSegment(e.target.value)}
            className="bg-white text-slate-800 text-xs rounded-lg px-3 py-2"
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
            className="bg-white text-slate-800 text-xs rounded-lg px-3 py-2"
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
            className="bg-white text-slate-800 text-xs rounded-lg px-3 py-2"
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
            className="bg-[#FDB913] hover:bg-amber-400 text-[#13294B] font-bold text-xs px-4 py-2 rounded-lg transition"
          >
            Reset
          </button>
        </header>

        {/* BREADCRUMB & STATUS */}
        <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs text-slate-500">
              <span className="underline text-[#13294B]">Monitoring NUFReP</span> /{" "}
              <span className="capitalize font-medium text-slate-700">{activeTab}</span>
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
              <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-[#FDB913]">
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
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 font-medium"
                    >
                      📋 Volume HPS belum diisi, kontraktor belum bisa melapor →
                    </button>
                  )}
                  {(filledContractFieldsCount < 11 || state.planCurve.length === 0) && (
                    <button
                      onClick={() => setActiveTab("master")}
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 font-medium"
                    >
                      📁 Info proyek / jadwal rencana belum lengkap →
                    </button>
                  )}
                </div>
              </div>

              <h2 className="text-base font-bold text-slate-800">
                Pekerjaan belum dilaporkan: laporan minggu ke-{activeReport.week} menunggu diisi kontraktor
              </h2>

              {/* Contract Card */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-bold text-slate-800">{state.projectInfo.namaPaket}</h3>
                    <span className="text-[11px] bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-medium">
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
                    className="text-xs font-semibold text-[#13294B] flex items-center gap-1 hover:underline"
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
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm">Deviasi progres</h3>
                {deviationPercent === null ? (
                  <p className="text-xs text-slate-500 mt-2">
                    Deviasi (realisasi – rencana) belum bisa dihitung karena jadwal rencana belum diisi di menu Master data.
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
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Progres pekerjaan</h3>
                    <span className="text-xs text-slate-400">
                      {latestApprovedWeek === 0 ? "Belum mulai" : `Berjalan (M${latestApprovedWeek})`}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-50 rounded-lg p-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full border-4 border-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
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
                    <div className="bg-amber-50/70 rounded-lg p-3">
                      <div className="text-[11px] text-amber-800">Minggu disetujui</div>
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

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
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
                    <div className="bg-amber-50/70 rounded-lg p-3">
                      <div className="text-[11px] text-amber-800">Dalam {SEGMENTS.length} segmen</div>
                      <div className="text-base font-bold text-slate-800 mt-1">
                        {state.hpsItems.length} item
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-3">
                    {totalHpsAmount === 0
                      ? "Volume dan harga satuan HPS belum diisi (menu Master data)."
                      : `${filledHpsCount} dari ${state.hpsItems.length} item HPS telah terisi volume & harga.`}
                  </p>
                </div>
              </div>

              {/* Status Segmen, Kendala, Laporan Mingguan 3-Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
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
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 border-t-4 border-t-[#FDB913]">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Kendala</h3>
                    <button
                      onClick={() => {
                        setActiveTab("kendala");
                        setShowIssueForm(true);
                      }}
                      className="bg-[#FDB913] text-[#13294B] font-bold text-xs px-2.5 py-1 rounded-lg"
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
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm mb-3">Laporan mingguan</h3>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {(["Draft", "Diajukan", "Diperiksa", "Disetujui"] as const).map((st) => (
                        <span
                          key={st}
                          className={`px-2.5 py-1 rounded font-semibold ${
                            activeReport.status === st
                              ? "bg-[#13294B] text-white"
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
                    className="w-full mt-4 bg-[#13294B] hover:bg-slate-800 text-white font-semibold text-xs py-2.5 rounded-lg"
                  >
                    Buka laporan mingguan
                  </button>
                </div>
              </div>

              {/* Photo Summary */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold text-slate-800 text-sm">Laporan foto lapangan</h3>
                  <button
                    onClick={() => setActiveTab("foto")}
                    className="text-xs border border-slate-200 px-3 py-1 rounded-lg hover:bg-slate-50"
                  >
                    Buka semua →
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <div className="text-lg font-bold text-slate-800">{state.photos.length}</div>
                    <div className="text-xs text-slate-500">foto 7 hari terakhir</div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <div className="text-lg font-bold text-slate-800">{state.photos.length}</div>
                    <div className="text-xs text-slate-500">total foto</div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <div className="text-lg font-bold text-slate-800">
                      {new Set(state.photos.map((p) => p.uploader)).size}
                    </div>
                    <div className="text-xs text-slate-500">pelapor minggu ini</div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <div className="text-lg font-bold text-slate-800">
                      {state.photos.filter((p) => p.stage.startsWith("Awal")).length}·
                      {state.photos.filter((p) => p.stage.startsWith("Tengah")).length}·
                      {state.photos.filter((p) => p.stage.startsWith("Akhir")).length}
                    </div>
                    <div className="text-xs text-slate-500">tahap awal·tengah·akhir</div>
                  </div>
                </div>
                {state.photos.length === 0 && (
                  <p className="text-xs text-slate-500 mt-3">
                    Belum ada laporan foto. Kontraktor dan konsultan bisa mengunggah dari menu Laporan foto.
                  </p>
                )}
              </div>

              {/* Kurva S Proyek */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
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
                  terminPoints={state.termins.map((t, idx) => ({
                    week: (idx + 1) * 10,
                    percent: t.cumulativePercent,
                  }))}
                />
                <p className="text-[11px] text-slate-500 mt-2">
                  {state.planCurve.length === 0
                    ? "Garis rencana belum tampil karena jadwal rencana belum diisi di menu Master data. "
                    : ""}
                  Realisasi bertambah satu titik setiap laporan mingguan disetujui PPK.
                </p>
              </div>

              {/* Realisasi Fisik Per Segmen Bar */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm mb-4">Realisasi fisik per segmen</h3>
                <div className="space-y-3 text-xs">
                  {segmentStats.map((seg) => (
                    <div key={seg.code} className="grid grid-cols-12 items-center gap-3">
                      <div className="col-span-5 sm:col-span-4 text-slate-700 font-medium truncate">
                        {seg.code} · {seg.name}
                      </div>
                      <div className="col-span-5 sm:col-span-7 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#13294B] h-full rounded-full transition-all"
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
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Laporan kendala</h2>
                  <p className="text-xs text-slate-500">
                    Kategori AGHT: Ancaman, Gangguan, Hambatan, Tantangan.
                  </p>
                </div>
                <button
                  onClick={() => setShowIssueForm(!showIssueForm)}
                  className="bg-[#FDB913] hover:bg-amber-400 text-[#13294B] font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Tambah Laporan AGHT
                </button>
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
                        placeholder="Misal: Utilitas pipa PDAM melintang di trase saluran..."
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
                        className="bg-[#13294B] text-white font-semibold px-4 rounded-lg"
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
                    </tr>
                  </thead>
                  <tbody>
                    {state.issues.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-4 text-slate-500">
                          Belum ada laporan kendala.
                        </td>
                      </tr>
                    ) : (
                      state.issues.map((iss) => (
                        <tr key={iss.id} className="border-b border-slate-100">
                          <td className="p-3">{iss.date}</td>
                          <td className="p-3 font-semibold">{iss.segmentCode}</td>
                          <td className="p-3">
                            <span className="font-bold text-amber-700">[{iss.category}]</span>{" "}
                            {iss.description}
                          </td>
                          <td className="p-3">{iss.followedUpBy}</td>
                          <td className="p-3">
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
                                }));
                              }}
                              className="border border-slate-300 rounded px-2 py-1 bg-white"
                            >
                              <option value="Belum ditindaklanjuti">Belum ditindaklanjuti</option>
                              <option value="Sedang ditindaklanjuti">Sedang ditindaklanjuti</option>
                              <option value="Selesai">Selesai</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= LAPORAN FOTO ================= */}
          {activeTab === "foto" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
                <h2 className="text-lg font-bold text-slate-800">Laporan foto lapangan</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Foto pekerjaan beserta titik koordinatnya. Kontraktor dan konsultan supervisi mengunggah; semua pengguna bisa melihat.
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-5">
                  <div className="border-t-4 border-[#FDB913] bg-slate-50 p-4 rounded-xl space-y-3">
                    <h3 className="font-bold text-sm text-slate-800">Unggah foto</h3>
                    {currentRole !== "Kontraktor" &&
                    currentRole !== "Konsultan Supervisi" &&
                    currentRole !== "Admin Sistem" ? (
                      <p className="text-xs text-slate-600">
                        Hanya Kontraktor dan Konsultan Supervisi yang bisa mengunggah laporan foto. Peran Anda ({currentRole}) dapat melihat semua foto.
                      </p>
                    ) : (
                      <div className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-semibold mb-1">Segmen</label>
                            <select
                              value={newPhoto.segmentCode}
                              onChange={(e) => setNewPhoto({ ...newPhoto, segmentCode: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded-lg p-2"
                            >
                              {SEGMENTS.map((s) => (
                                <option key={s.code} value={s.code}>
                                  {s.code} · {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Tahap Pekerjaan</label>
                            <select
                              value={newPhoto.stage}
                              onChange={(e) =>
                                setNewPhoto({ ...newPhoto, stage: e.target.value as PhotoReport["stage"] })
                              }
                              className="w-full bg-white border border-slate-300 rounded-lg p-2"
                            >
                              <option value="Awal (0%)">Awal (0%)</option>
                              <option value="Tengah (50%)">Tengah (50%)</option>
                              <option value="Akhir (100%)">Akhir (100%)</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">
                            Pilih Foto Lapangan (Kamera / Galeri)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleSelectPhotoFile}
                            className="w-full bg-white border border-slate-300 rounded-lg p-1.5 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#13294B] file:text-white hover:file:bg-slate-800"
                          />
                          {photoUploading && (
                            <p className="text-[11px] text-amber-700 mt-1">
                              Memproses dan mengompresi foto...
                            </p>
                          )}
                          {newPhoto.imageDataUrl && (
                            <div className="mt-2 relative rounded-lg overflow-hidden border border-slate-200 bg-white">
                              <img
                                src={newPhoto.imageDataUrl}
                                alt="Pratinjau foto"
                                className="w-full h-36 object-cover"
                              />
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Keterangan Foto</label>
                          <input
                            type="text"
                            placeholder="Contoh: Pemancangan sheet pile Kali Kedurus STA 0+200"
                            value={newPhoto.caption}
                            onChange={(e) => setNewPhoto({ ...newPhoto, caption: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded-lg p-2"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">Koordinat Lokasi (GPS)</span>
                            <button
                              type="button"
                              onClick={handleGetCurrentGps}
                              disabled={gpsLoading}
                              className="text-[11px] bg-white border border-slate-300 hover:bg-slate-100 text-[#13294B] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1"
                            >
                              <LocateFixed className="w-3 h-3 text-amber-600" />
                              {gpsLoading ? "Mencari GPS..." : "Ambil GPS Saat Ini"}
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] text-slate-500 mb-0.5">Latitude</label>
                              <input
                                type="number"
                                step="0.000001"
                                value={newPhoto.lat}
                                onChange={(e) =>
                                  setNewPhoto({ ...newPhoto, lat: Number(e.target.value) })
                                }
                                className="w-full bg-white border border-slate-300 rounded-lg p-2"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500 mb-0.5">Longitude</label>
                              <input
                                type="number"
                                step="0.000001"
                                value={newPhoto.lng}
                                onChange={(e) =>
                                  setNewPhoto({ ...newPhoto, lng: Number(e.target.value) })
                                }
                                className="w-full bg-white border border-slate-300 rounded-lg p-2"
                              />
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (!newPhoto.imageDataUrl) {
                              alert("Pilih file foto terlebih dahulu sebelum menyimpan.");
                              return;
                            }
                            const created: PhotoReport = {
                              id: `ph-${Date.now()}`,
                              date: new Date().toLocaleDateString("id-ID"),
                              segmentCode: newPhoto.segmentCode,
                              stage: newPhoto.stage,
                              caption: newPhoto.caption || `Dokumentasi ${newPhoto.segmentCode}`,
                              lat: newPhoto.lat,
                              lng: newPhoto.lng,
                              uploader: currentDisplayName,
                              imageUrl: newPhoto.imageDataUrl,
                            };
                            saveState((prev) => ({
                              ...prev,
                              photos: [created, ...prev.photos],
                              logs: addLog(`mengunggah foto lapangan segmen ${created.segmentCode}`, prev),
                            }));
                            setNewPhoto({ ...newPhoto, caption: "", imageDataUrl: "" });
                          }}
                          className="bg-[#13294B] hover:bg-slate-800 text-white font-semibold px-4 py-2 rounded-lg"
                        >
                          Simpan Laporan Foto
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-bold text-sm text-slate-800">
                      Peta titik pekerjaan (Kali Kedurus, Kota Surabaya)
                    </h3>
                    <div className="rounded-xl overflow-hidden border border-slate-200 h-72 bg-slate-100 relative">
                      <iframe
                        title="Peta Kali Kedurus Kota Surabaya"
                        className="w-full h-full border-0"
                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                          newPhoto.lng - 0.03
                        }%2C${newPhoto.lat - 0.02}%2C${newPhoto.lng + 0.03}%2C${
                          newPhoto.lat + 0.02
                        }&layer=mapnik&marker=${newPhoto.lat}%2C${newPhoto.lng}`}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Titik peta saat ini: {newPhoto.lat}, {newPhoto.lng}
                    </p>
                  </div>
                </div>

                {state.photos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                    {state.photos.map((ph) => (
                      <div key={ph.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                        <img src={ph.imageUrl} alt={ph.caption} className="w-full h-44 object-cover" />
                        <div className="p-3 text-xs space-y-1">
                          <div className="font-bold text-slate-800">
                            {ph.segmentCode} · {ph.stage}
                          </div>
                          <div className="text-slate-600">{ph.caption}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {ph.lat}, {ph.lng} · {ph.date}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Diunggah oleh: {ph.uploader}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= LAPORAN MINGGUAN ================= */}
          {activeTab === "mingguan" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div className="flex items-center gap-3">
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
                          ? "bg-[#13294B] text-white"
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
                        className="bg-[#FDB913] text-[#13294B] font-bold px-4 py-2 rounded-lg"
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
                    Master data → Item pekerjaan (HPS)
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
                            <td className="p-3 text-right">
                              <button
                                onClick={() =>
                                  setInspectSegment(inspectSegment === seg.code ? null : seg.code)
                                }
                                className="border border-slate-200 hover:bg-white px-3 py-1 rounded-lg font-medium"
                              >
                                {inspectSegment === seg.code ? "Tutup item" : "Lihat item"}
                              </button>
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
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {segItems.map((it) => {
                                      const prevVol = getCumulativeVolumeForItem(
                                        it.id,
                                        activeReport.week - 1,
                                        false
                                      );
                                      const canEdit =
                                        (currentRole === "Kontraktor" || currentRole === "Admin Sistem") &&
                                        activeReport.status === "Draft" &&
                                        it.volume > 0;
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
                                                {it.volume === 0
                                                  ? "HPS 0"
                                                  : activeReport.volumes[it.id] || 0}
                                              </span>
                                            )}
                                          </td>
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
          )}

          {/* ================= REALISASI FISIK ================= */}
          {activeTab === "fisik" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-4">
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

          {/* ================= PROGNOSIS KEUANGAN ================= */}
          {activeTab === "prognosis" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Prognosis keuangan</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Rencana pencairan kontrak per tahap (termin). PPK mengisi tanggal dan persen kumulatif tiap tahap; tahap terakhir otomatis 100%.
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="font-bold text-sm text-slate-800">
                  {state.projectInfo.namaPaket} ·{" "}
                  {formatMiliar(state.projectInfo.nilaiKontrak || totalHpsAmount)}
                </div>

                {state.termins.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada rencana pencairan.</p>
                ) : (
                  <table className="w-full text-xs border border-slate-200 rounded-lg">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-2.5 text-left">Tahap / Termin</th>
                        <th className="p-2.5 text-left">Target Tanggal</th>
                        <th className="p-2.5 text-right">Kumulatif (%)</th>
                        <th className="p-2.5 text-right">Nilai Cair (Rp)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.termins.map((t) => (
                        <tr key={t.id} className="border-t border-slate-100">
                          <td className="p-2.5 font-medium">{t.stageName}</td>
                          <td className="p-2.5">{t.targetDate || "-"}</td>
                          <td className="p-2.5 text-right font-bold">{t.cumulativePercent}%</td>
                          <td className="p-2.5 text-right">
                            {formatRupiah(
                              ((state.projectInfo.nilaiKontrak || totalHpsAmount) *
                                t.cumulativePercent) /
                                100
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentRole === "PPK" || currentRole === "Admin Sistem" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 text-xs">
                    <input
                      type="text"
                      placeholder="Nama Termin (mis. Termin 1)"
                      value={newTermin.stageName}
                      onChange={(e) => setNewTermin({ ...newTermin, stageName: e.target.value })}
                      className="border border-slate-300 rounded-lg p-2"
                    />
                    <input
                      type="date"
                      value={newTermin.targetDate}
                      onChange={(e) => setNewTermin({ ...newTermin, targetDate: e.target.value })}
                      className="border border-slate-300 rounded-lg p-2"
                    />
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={newTermin.cumulativePercent}
                      onChange={(e) =>
                        setNewTermin({ ...newTermin, cumulativePercent: Number(e.target.value) })
                      }
                      className="border border-slate-300 rounded-lg p-2"
                    />
                    <button
                      onClick={() => {
                        const created: TerminPlan = {
                          id: `tr-${Date.now()}`,
                          stageName: newTermin.stageName,
                          targetDate: newTermin.targetDate,
                          cumulativePercent: newTermin.cumulativePercent,
                        };
                        saveState((prev) => ({
                          ...prev,
                          termins: [...prev.termins, created],
                          logs: addLog(`menambahkan rencana pencairan ${created.stageName}`, prev),
                        }));
                      }}
                      className="bg-[#13294B] text-white font-semibold rounded-lg px-4 py-2"
                    >
                      + Tambah Tahap
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Hanya PPK / Admin yang bisa mengisi.</p>
                )}
              </div>
            </div>
          )}

          {/* ================= REKAPITULASI & RIWAYAT ================= */}
          {activeTab === "rekap" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-800">Rekapitulasi & riwayat</h2>
                <button
                  onClick={() => handlePrintOfficialReport(latestApprovedWeek)}
                  className="no-print bg-[#13294B] text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak / PDF laporan
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border border-slate-100 border-t-4 border-t-[#FDB913]">
                  <h3 className="font-bold text-sm text-slate-800 mb-3">Rekap per bagian pekerjaan</h3>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Bagian</th>
                        <th className="p-2.5 text-center">Segmen</th>
                        <th className="p-2.5 text-center">Item</th>
                        <th className="p-2.5 text-right">Nilai</th>
                        <th className="p-2.5 text-right">Bobot</th>
                        <th className="p-2.5 text-right">Progres</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from(new Set(SEGMENTS.map((s) => s.group))).map((grp) => {
                        const grpSegs = segmentStats.filter((s) => s.group === grp);
                        const segCount = grpSegs.length;
                        const itCount = grpSegs.reduce((s, x) => s + x.itemCount, 0);
                        const valRp = grpSegs.reduce((s, x) => s + x.totalRp, 0);
                        const weightPct = totalHpsAmount > 0 ? (valRp / totalHpsAmount) * 100 : 0;
                        const progPct =
                          valRp > 0
                            ? (grpSegs.reduce((s, x) => s + (x.progress / 100) * x.totalRp, 0) /
                                valRp) *
                              100
                            : 0;
                        return (
                          <tr key={grp} className="border-b border-slate-100">
                            <td className="p-2.5 font-medium text-slate-800">{grp}</td>
                            <td className="p-2.5 text-center">{segCount}</td>
                            <td className="p-2.5 text-center">{itCount}</td>
                            <td className="p-2.5 text-right">{formatMiliar(valRp)}</td>
                            <td className="p-2.5 text-right">{formatPercent(weightPct)}</td>
                            <td className="p-2.5 text-right">{formatPercent(progPct)}</td>
                          </tr>
                        );
                      })}
                      <tr className="font-bold bg-slate-50">
                        <td className="p-2.5">Total</td>
                        <td className="p-2.5 text-center">{SEGMENTS.length}</td>
                        <td className="p-2.5 text-center">{state.hpsItems.length}</td>
                        <td className="p-2.5 text-right">{formatMiliar(totalHpsAmount)}</td>
                        <td className="p-2.5 text-right">100%</td>
                        <td className="p-2.5 text-right">{formatPercent(overallRealizationPercent)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
                  <h3 className="font-bold text-sm text-slate-800 mb-3">Riwayat perubahan</h3>
                  <div className="space-y-3 text-xs max-h-96 overflow-y-auto">
                    {state.logs.map((lg) => (
                      <div key={lg.id} className="border-b border-slate-100 pb-2.5">
                        <div className="text-slate-600">
                          <span className="text-slate-400">{lg.timestamp}</span> ·{" "}
                          <strong className="text-slate-800">{lg.actor}</strong> · {lg.action}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= MANAJEMEN PENGGUNA ================= */}
          {activeTab === "pengguna" && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-4">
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
                      <th className="p-3 text-right">Akun</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.users.map((u) => {
                      const accessDesc: Record<UserRole, string> = {
                        Pimpinan: "Lihat semua",
                        Kontraktor: "Isi volume mingguan, lapor kendala",
                        "Admin Sistem": "Kelola akun dan peran, lihat semua",
                        PPK: "Setujui laporan, prognosis, atur peran",
                        "Konsultan Supervisi": "Periksa laporan, tindak lanjut kendala",
                      };
                      return (
                        <tr key={u.id} className="border-b border-slate-100">
                          <td className="p-3 font-semibold text-slate-800">{u.name}</td>
                          <td className="p-3 font-mono text-slate-600">{u.username}</td>
                          <td className="p-3">
                            <select
                              value={u.role}
                              disabled={currentRole !== "Admin Sistem" && currentRole !== "PPK"}
                              onChange={(e) => {
                                const newRole = e.target.value as UserRole;
                                saveState((prev) => ({
                                  ...prev,
                                  users: prev.users.map((x) =>
                                    x.id === u.id ? { ...x, role: newRole } : x
                                  ),
                                }));
                              }}
                              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium"
                            >
                              <option value="Pimpinan">Pimpinan</option>
                              <option value="Kontraktor">Kontraktor</option>
                              <option value="Admin Sistem">Admin Sistem</option>
                              <option value="PPK">PPK</option>
                              <option value="Konsultan Supervisi">Konsultan Supervisi</option>
                            </select>
                          </td>
                          <td className="p-3 text-slate-500">{accessDesc[u.role]}</td>
                          <td className="p-3 space-y-1.5">
                            <input
                              type="email"
                              placeholder="email@gmail.com"
                              value={u.email}
                              onChange={(e) =>
                                saveState((prev) => ({
                                  ...prev,
                                  users: prev.users.map((x) =>
                                    x.id === u.id ? { ...x, email: e.target.value } : x
                                  ),
                                }))
                              }
                              className="block w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1"
                            />
                            <input
                              type="text"
                              placeholder="No. WA, mis. 0812..."
                              value={u.wa}
                              onChange={(e) =>
                                saveState((prev) => ({
                                  ...prev,
                                  users: prev.users.map((x) =>
                                    x.id === u.id ? { ...x, wa: e.target.value } : x
                                  ),
                                }))
                              }
                              className="block w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1"
                            />
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={async () => {
                                if (!u.email || !supabase) {
                                  alert("Isi alamat email notifikasi pengguna terlebih dahulu.");
                                  return;
                                }
                                await supabase.auth.resetPasswordForEmail(u.email);
                                alert(`Tautan atur ulang kata sandi dikirim ke ${u.email}`);
                              }}
                              className="border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg font-medium"
                            >
                              {u.role === "Admin Sistem" ? "Ganti password saya" : "Reset password"}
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

          {/* ================= MASTER DATA ================= */}
          {activeTab === "master" && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-slate-800">Master data</h2>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 border-t-4 border-t-[#FDB913] space-y-5">
                <div>
                  <h3 className="font-bold text-base text-slate-800">Info proyek & jadwal rencana</h3>
                  <p className="text-xs text-slate-500">
                    Diisi PPK atau admin. Kosongkan bila data belum pasti; di dashboard akan tertulis &quot;Belum diisi&quot;.
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">Nama paket</label>
                    <input
                      type="text"
                      value={state.projectInfo.namaPaket}
                      onChange={(e) =>
                        saveState((prev) => ({
                          ...prev,
                          projectInfo: { ...prev.projectInfo, namaPaket: e.target.value },
                        }))
                      }
                      className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5 font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Nomor kontrak</label>
                      <input
                        type="text"
                        value={state.projectInfo.nomorKontrak}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, nomorKontrak: e.target.value },
                          }))
                        }
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Tanggal kontrak</label>
                      <input
                        type="date"
                        value={state.projectInfo.tanggalKontrak}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, tanggalKontrak: e.target.value },
                          }))
                        }
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Nilai kontrak (Rp)</label>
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
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Kontraktor pelaksana</label>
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
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Konsultan supervisi</label>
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
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">PPK</label>
                      <input
                        type="text"
                        value={state.projectInfo.ppk}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, ppk: e.target.value },
                          }))
                        }
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Satker</label>
                      <input
                        type="text"
                        value={state.projectInfo.satker}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, satker: e.target.value },
                          }))
                        }
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Sumber dana / TA</label>
                      <input
                        type="text"
                        value={state.projectInfo.sumberDana}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, sumberDana: e.target.value },
                          }))
                        }
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Lokasi</label>
                      <input
                        type="text"
                        value={state.projectInfo.lokasi}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, lokasi: e.target.value },
                          }))
                        }
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Tanggal SPMK (mulai)</label>
                      <input
                        type="date"
                        value={state.projectInfo.tanggalSpmk}
                        onChange={(e) =>
                          saveState((prev) => ({
                            ...prev,
                            projectInfo: { ...prev.projectInfo, tanggalSpmk: e.target.value },
                          }))
                        }
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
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
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 space-y-2 text-xs">
                  <h4 className="font-bold text-slate-800">Jadwal rencana (kurva S rencana)</h4>
                  <p className="text-slate-500">
                    Persen <strong>kumulatif</strong> rencana fisik per minggu dari time schedule kontraktor, satu angka per baris (baris 1 = minggu ke-1). Angka harus naik dan diakhiri 100.
                  </p>
                  <textarea
                    rows={5}
                    placeholder={"contoh:\n0,8\n1,9\n3,5\n...\n100"}
                    value={planText}
                    onChange={(e) => setPlanText(e.target.value)}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl p-3 font-mono"
                  />

                  <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={handleDownloadPlanTemplate}
                        className="border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-lg font-semibold"
                      >
                        Unduh template jadwal
                      </button>
                      <label className="border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-lg font-semibold cursor-pointer">
                        Impor Excel jadwal
                        <input
                          type="file"
                          accept=".xlsx,.xls"
                          onChange={handleImportPlanExcel}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <button
                      onClick={() => {
                        const parsedCurve = planText
                          .split(/\r?\n/)
                          .map((line) => Number(line.trim().replace(",", ".")))
                          .filter((n) => !isNaN(n) && n > 0);
                        saveState((prev) => ({
                          ...prev,
                          planCurve: parsedCurve,
                          logs: addLog("menyimpan info proyek dan jadwal rencana", prev),
                        }));
                        alert("Info proyek dan jadwal rencana berhasil disimpan ke Cloud!");
                      }}
                      className="bg-[#13294B] hover:bg-slate-800 text-white font-bold px-5 py-2.5 rounded-lg"
                    >
                      Simpan info proyek
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 2: Item Pekerjaan (HPS) */}
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h3 className="font-bold text-base text-slate-800">Item pekerjaan (HPS)</h3>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                        state.hpsLocked
                          ? "bg-rose-100 text-rose-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {state.hpsLocked ? (
                        <>
                          <Lock className="w-3 h-3" /> Terkunci
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3 h-3" /> Terbuka
                        </>
                      )}
                    </span>
                    <span className="text-xs text-slate-500">
                      Nilai total{" "}
                      <strong className="text-sm text-slate-800">
                        {formatRupiah(totalHpsAmount)}
                      </strong>{" "}
                      · {state.hpsItems.length} item
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    onClick={handleDownloadHpsTemplate}
                    className="border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Excel / template
                  </button>

                  {!state.hpsLocked && (
                    <>
                      <label className="border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Impor dari Excel
                        <input
                          type="file"
                          accept=".xlsx,.xls"
                          onChange={handleImportHpsExcel}
                          className="hidden"
                        />
                      </label>

                      <button
                        onClick={() => setEditingHps(!editingHps)}
                        className="bg-[#13294B] text-white font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5"
                      >
                        {editingHps ? (
                          <>
                            <Save className="w-3.5 h-3.5 text-[#FDB913]" /> Selesai edit HPS
                          </>
                        ) : (
                          <>
                            <Edit3 className="w-3.5 h-3.5 text-[#FDB913]" /> Edit volume & harga
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Cari uraian atau kode"
                  value={hpsSearch}
                  onChange={(e) => setHpsSearch(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-xs"
                />

                <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[600px]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="p-3">Kode</th>
                        <th className="p-3">Uraian</th>
                        <th className="p-3 text-right">Volume</th>
                        <th className="p-3">Sat</th>
                        <th className="p-3 text-right">Harga Satuan</th>
                        <th className="p-3 text-right">Jumlah</th>
                        <th className="p-3 text-right">Bobot</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SEGMENTS.map((seg) => {
                        const segItems = state.hpsItems.filter(
                          (it) =>
                            it.segmentCode === seg.code &&
                            (hpsSearch === "" ||
                              it.code.toLowerCase().includes(hpsSearch.toLowerCase()) ||
                              it.description.toLowerCase().includes(hpsSearch.toLowerCase()))
                        );
                        if (segItems.length === 0) return null;

                        return (
                          <React.Fragment key={seg.code}>
                            <tr className="bg-slate-100/80 font-bold text-[#13294B]">
                              <td colSpan={7} className="p-2.5">
                                {seg.code} · {seg.name}
                              </td>
                            </tr>
                            {segItems.map((it) => {
                              const jumlah = it.volume * it.unitPrice;
                              const bobot =
                                totalHpsAmount > 0 ? (jumlah / totalHpsAmount) * 100 : 0;
                              return (
                                <tr key={it.id} className="border-b border-slate-100">
                                  <td className="p-3 font-mono text-slate-600">{it.code}</td>
                                  <td className="p-3">
                                    <div className="text-slate-800">{it.description}</div>
                                    {it.ahsp && (
                                      <div className="text-[11px] text-slate-400">{it.ahsp}</div>
                                    )}
                                  </td>
                                  <td className="p-3 text-right">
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
                                      it.volume.toFixed(2).replace(".", ",")
                                    )}
                                  </td>
                                  <td className="p-3">{it.unit}</td>
                                  <td className="p-3 text-right">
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
                                  <td className="p-3 text-right font-medium">
                                    {formatRupiah(jumlah)}
                                  </td>
                                  <td className="p-3 text-right">{formatPercent(bobot, 3)}</td>
                                </tr>
                              );
                            })}
                          </React.Fragment>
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
          ? "bg-[#FDB913] text-[#13294B] font-bold shadow-sm"
          : "text-slate-200 hover:bg-white/10"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
