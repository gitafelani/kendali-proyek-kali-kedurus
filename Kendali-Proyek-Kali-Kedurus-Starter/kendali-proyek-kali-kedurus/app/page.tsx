 "use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Activity, AlertTriangle, BarChart3, Bell, CalendarDays, Camera, CheckCircle2,
  ChevronDown, ClipboardList, Construction, Database, FileText, LayoutDashboard,
  LogOut, Menu, Search, Settings, Users, Wallet, X, Plus, Download, MapPin
} from "lucide-react";

type Section = "Dashboard" | "Laporan kendala" | "Laporan mingguan" | "Realisasi fisik" | "Prognosis keuangan" | "Rekapitulasi & riwayat" | "Master data" | "Manajemen pengguna";
type Issue = { id: number; title: string; segment: string; priority: string; status: string; date: string };
type Segment = {
  id: string;
  name: string;
  weight: number | null;
  contract_volume: number | null;
  unit: string | null;
};

const initialIssues: Issue[] = [
  { id: 1, title: "Akses alat berat pada area pekerjaan", segment: "Segmen 02", priority: "Tinggi", status: "Belum ditindaklanjuti", date: "14 Des 2026" },
  { id: 2, title: "Penyesuaian elevasi pekerjaan saluran", segment: "Segmen 04", priority: "Sedang", status: "Sedang ditindaklanjuti", date: "13 Des 2026" },
];

const nav: { label: Section; icon: any }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Laporan kendala", icon: AlertTriangle },
  { label: "Laporan mingguan", icon: CalendarDays },
  { label: "Realisasi fisik", icon: Activity },
  { label: "Prognosis keuangan", icon: Wallet },
  { label: "Rekapitulasi & riwayat", icon: ClipboardList },
  { label: "Master data", icon: Database },
  { label: "Manajemen pengguna", icon: Users },
];

export default function Home() {
  const [section, setSection] = useState<Section>("Dashboard");
  const [issues, setIssues] = useState<Issue[]>(initialIssues);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [filter, setFilter] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newSegment, setNewSegment] = useState("Segmen 01");
  const [newPriority, setNewPriority] = useState("Sedang");
  const [notice, setNotice] = useState("");
  const [progress, setProgress] = useState(42.5);
const [segments, setSegments] = useState<Segment[]>([]);
const [loadingSegments, setLoadingSegments] = useState(true);
const [editingSegmentId, setEditingSegmentId] = useState<string | null>(null);

const [segmentName, setSegmentName] = useState("");
const [segmentWeight, setSegmentWeight] = useState("0");
const [segmentVolume, setSegmentVolume] = useState("");
const [segmentUnit, setSegmentUnit] = useState("");
  const filteredIssues = useMemo(() => issues.filter(i => `${i.title} ${i.segment} ${i.status}`.toLowerCase().includes(filter.toLowerCase())), [issues, filter]);
async function loadSegments() {
  setLoadingSegments(true);

  const { data, error } = await supabase
    .from("segments")
    .select("id, name, weight, contract_volume, unit")
    .order("name", { ascending: true });

  if (error) {
    setNotice("Gagal membaca segmen: " + error.message);
  } else {
    setSegments(data ?? []);
  }

  setLoadingSegments(false);
}

useEffect(() => {
 async function saveSegment(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  if (!segmentName.trim()) {
    setNotice("Nama segmen wajib diisi.");
    return;
  }

  const payload = {
    name: segmentName.trim(),
    weight: Number(segmentWeight) || 0,
    contract_volume: segmentVolume.trim()
      ? Number(segmentVolume)
      : null,
    unit: segmentUnit.trim() || null,
  };

  const { error } = editingSegmentId
    ? await supabase
        .from("segments")
        .update(payload)
        .eq("id", editingSegmentId)
    : await supabase
        .from("segments")
        .insert(payload);

  if (error) {
    setNotice("Gagal menyimpan: " + error.message);
    return;
  }

  setNotice("Data segmen berhasil disimpan.");
  resetSegmentForm();
  await loadSegments();
}

function editSegment(segment: Segment) {
  setEditingSegmentId(segment.id);
  setSegmentName(segment.name);
  setSegmentWeight(String(segment.weight ?? 0));
  setSegmentVolume(
    segment.contract_volume == null
      ? ""
      : String(segment.contract_volume)
  );
  setSegmentUnit(segment.unit ?? "");
}

function resetSegmentForm() {
  setEditingSegmentId(null);
  setSegmentName("");
  setSegmentWeight("0");
  setSegmentVolume("");
  setSegmentUnit("");
}

async function deleteSegment(id: string) {
  if (!window.confirm("Yakin ingin menghapus segmen ini?")) return;

  const { error } = await supabase
    .from("segments")
    .delete()
    .eq("id", id);

  if (error) {
    setNotice("Gagal menghapus: " + error.message);
    return;
  }

  setNotice("Segmen berhasil dihapus.");
  await loadSegments();
}
 
  function addIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIssues([{ id: Date.now(), title: newTitle, segment: newSegment, priority: newPriority, status: "Belum ditindaklanjuti", date: new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) }, ...issues]);
    setNewTitle(""); setShowIssueForm(false); setSection("Laporan kendala");
    setNotice("Kendala ditambahkan pada data demo. Hubungkan Supabase untuk penyimpanan bersama.");
    setTimeout(() => setNotice(""), 5000);
  }

  function exportIssues() {
    const csv = ["ID,Kendala,Segmen,Prioritas,Status,Tanggal", ...issues.map(i => [i.id, `"${i.title.replaceAll('"','""')}"`, i.segment, i.priority, i.status, i.date].join(","))].join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "laporan-kendala-kali-kedurus.csv"; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <main className="shell">
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Construction size={23}/></div>
          <div><strong>KENDALI PROYEK</strong><span>KALI KEDURUS</span></div>
          <button className="close-menu" onClick={() => setMobileMenu(false)}><X size={18}/></button>
        </div>
        <div className="project-chip"><span className="online-dot"/> Sistem Monitoring Proyek <ChevronDown size={14}/></div>
        <div className="nav-caption">MENU UTAMA</div>
        <nav>
          {nav.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${section === label ? "active" : ""}`} onClick={() => { setSection(label); setMobileMenu(false); }}>
              <Icon size={18}/><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item"><Settings size={18}/>Pengaturan umum</button>
          <div className="user-mini"><div className="avatar">AD</div><div><b>Administrator</b><small>Admin proyek</small></div><LogOut size={16}/></div>
        </div>
      </aside>

      <section className="main">
        <header className="topbar">
          <button className="hamburger" onClick={() => setMobileMenu(true)}><Menu/></button>
          <div className="crumb">Kendali Proyek <span>/</span> {section}</div>
          <div className="top-actions"><span className="server-status"><i/> Online</span><button className="icon-button"><Bell size={18}/></button><div className="avatar">AD</div></div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div><div className="eyebrow">PROJECT CONTROL SYSTEM</div><h1>{section}</h1><p>Monitoring dan pengendalian pekerjaan Proyek Kali Kedurus.</p></div>
            <div className="heading-actions"><button className="btn light" onClick={exportIssues}><Download size={16}/> Ekspor data</button>{section === "Laporan kendala" && <button className="btn primary" onClick={() => setShowIssueForm(true)}><Plus size={17}/> Laporkan kendala</button>}</div>
          </div>

          {notice && <div className="notice">{notice}</div>}

          {section === "Dashboard" && <>
            <div className="filterbar"><div className="filter-label">FILTER</div><label><Search size={16}/><input placeholder="Cari segmen / pekerjaan..." value={filter} onChange={e => setFilter(e.target.value)}/></label><select><option>Semua segmen</option><option>Segmen 01</option><option>Segmen 02</option></select><select><option>Semua status</option><option>Aman</option><option>Terlambat</option></select><button className="btn light" onClick={() => setFilter("")}>Reset</button></div>
            <div className="summary-line">Ringkasan kondisi proyek <b>Per 14 Desember 2026</b></div>
            <div className="grid four">
              <Stat title="Progres fisik" value={`${progress.toFixed(2)}%`} sub="Realisasi kumulatif" icon={<Activity/>} tone="teal"/>
              <Stat title="Rencana progres" value="46,00%" sub="Target periode berjalan" icon={<BarChart3/>} tone="blue"/>
              <Stat title="Deviasi progres" value="-3,50%" sub="Tertinggal dari rencana" icon={<AlertTriangle/>} tone="orange"/>
              <Stat title="Status proyek" value="Perhatian" sub="Perlu pemantauan" icon={<CheckCircle2/>} tone="red"/>
            </div>
            <div className="grid two">
              <div className="panel">
                <div className="panel-head"><div><h2>Progres pekerjaan</h2><p>Perbandingan rencana dan realisasi fisik</p></div><span className="pill warning">Perlu perhatian</span></div>
                <div className="progress-wrap"><div className="progress-number">{progress.toFixed(2)}<small>%</small></div><div className="progress-track"><div className="progress-fill" style={{width:`${progress}%`}}/></div><div className="progress-meta"><span>Realisasi</span><b>Target 46,00%</b></div></div>
                <div className="mini-stats"><div><small>Mulai proyek</small><b>—</b></div><div><small>Minggu pelaporan</small><b>Minggu berjalan</b></div><div><small>Periode</small><b>Belum diatur</b></div></div>
              </div>
              <div className="panel">
                <div className="panel-head"><div><h2>Nilai pekerjaan</h2><p>Ringkasan anggaran proyek</p></div><span className="tag">RUPIAH</span></div>
                <div className="money-main">Belum diinput</div>
                <div className="money-grid"><div><small>Nilai kontrak</small><b>—</b></div><div><small>Realisasi biaya</small><b>—</b></div><div><small>Sisa anggaran</small><b>—</b></div></div>
                <p className="muted-note">Lengkapi nilai kontrak dan data HPS melalui menu Master Data.</p>
              </div>
            </div>
            <div className="grid three">
              <div className="panel"><div className="panel-head"><h2>Status segmen</h2><span className="muted">Ringkasan</span></div><StatusRow color="red" label="Terlambat" value="—"/><StatusRow color="orange" label="Perlu perhatian" value="—"/><StatusRow color="green" label="Aman" value="—"/><StatusRow color="gray" label="Belum mulai" value="—"/></div>
              <div className="panel"><div className="panel-head"><h2>Kendala</h2><button className="btn primary small" onClick={() => setShowIssueForm(true)}><Plus size={14}/> Lapor</button></div><StatusRow color="red" label="Belum ditindaklanjuti" value={issues.filter(i=>i.status==="Belum ditindaklanjuti").length}/><StatusRow color="orange" label="Sedang ditindaklanjuti" value={issues.filter(i=>i.status==="Sedang ditindaklanjuti").length}/><StatusRow color="green" label="Selesai" value={issues.filter(i=>i.status==="Selesai").length}/><StatusRow color="blue" label="Total laporan" value={issues.length}/></div>
              <div className="panel"><div className="panel-head"><h2>Laporan mingguan</h2><span className="pill neutral">Draft</span></div><p className="weekly-copy">Belum ada laporan mingguan yang diajukan. Data progres dapat diisi melalui menu Realisasi Fisik.</p><button className="btn light full" onClick={() => setSection("Laporan mingguan")}>Buka laporan mingguan</button></div>
            </div>
          </>}

          {section === "Laporan kendala" && <div className="panel">
            <div className="table-tools"><div><h2>Daftar laporan kendala</h2><p>Catat hambatan, penanggung jawab, dan tindak lanjut.</p></div><label className="searchbox"><Search size={16}/><input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Cari laporan..."/></label></div>
            <div className="table-scroll"><table><thead><tr><th>Tanggal</th><th>Uraian kendala</th><th>Segmen</th><th>Prioritas</th><th>Status</th></tr></thead><tbody>{filteredIssues.map(i=><tr key={i.id}><td>{i.date}</td><td><b>{i.title}</b></td><td>{i.segment}</td><td><span className={`pill ${i.priority==="Tinggi"?"danger":i.priority==="Sedang"?"warning":"neutral"}`}>{i.priority}</span></td><td><span className={`pill ${i.status==="Selesai"?"success":i.status.startsWith("Sedang")?"warning":"danger"}`}>{i.status}</span></td></tr>)}</tbody></table></div>
            {filteredIssues.length===0 && <div className="empty">Belum ada data yang cocok dengan pencarian.</div>}
          </div>}

          {section === "Realisasi fisik" && <div className="panel">
            <div className="panel-head"><div><h2>Input realisasi fisik</h2><p>Contoh kontrol progres untuk tampilan awal. Masukkan angka aktual proyek.</p></div></div>
            <div className="form-grid"><label>Progres realisasi (%)<input type="number" min="0" max="100" step="0.01" value={progress} onChange={e=>setProgress(Math.max(0,Math.min(100,Number(e.target.value))))}/></label><label>Periode laporan<select><option>Minggu berjalan</option>{Array.from({length:20},(_,i)=><option key={i}>Minggu ke-{i+1}</option>)}</select></label><label>Segmen pekerjaan<select><option>Semua segmen</option>{Array.from({length:14},(_,i)=><option key={i}>Segmen {String(i+1).padStart(2,"0")}</option>)}</select></label><label>Catatan<input placeholder="Uraian realisasi pekerjaan"/></label></div>
            <div className="callout"><Activity size={18}/> Nilai pada halaman ini masih data demo di browser. Simpan ke Supabase setelah konfigurasi backend.</div>
          </div>}

          {section === "Laporan mingguan" && <div className="panel"><div className="panel-head"><div><h2>Siklus laporan mingguan</h2><p>Alur pemeriksaan laporan proyek.</p></div><span className="pill neutral">Draft</span></div><div className="workflow">{["Draft","Diajukan","Diperiksa","Disetujui"].map((s,i)=><div className={`workflow-step ${i===0?"current":""}`} key={s}><div>{i+1}</div><b>{s}</b><small>{i===0?"Pengisian data":i===1?"Oleh pelaksana":i===2?"Oleh pemeriksa":"Persetujuan akhir"}</small></div>)}</div><div className="empty">Belum ada laporan mingguan proyek. Buat laporan setelah data segmen dan periode pekerjaan diisi.</div></div>}

          {section === "Prognosis keuangan" && <div className="grid three">{["Nilai kontrak","Realisasi keuangan","Prognosis akhir"].map(t=><div className="panel" key={t}><small className="muted">{t}</small><div className="money-main">Belum diinput</div><p className="muted-note">Lengkapi data anggaran pada Master Data.</p></div>)}<div className="panel wide"><h2>Kontrol keuangan</h2><p className="muted-note">Modul ini disiapkan untuk membandingkan rencana penyerapan, realisasi, dan proyeksi biaya sampai akhir proyek.</p></div></div>}

          {section === "Rekapitulasi & riwayat" && <div className="panel"><div className="panel-head"><div><h2>Rekapitulasi aktivitas</h2><p>Riwayat perubahan data dan pelaporan.</p></div></div><div className="empty">Riwayat aktivitas akan muncul setelah database dan autentikasi diaktifkan.</div></div>}

          {section === "Master data" && <div className="grid two">{[{title:"Data proyek",desc:"Nama paket, lokasi, penyedia, konsultan, nilai kontrak, dan periode pelaksanaan.",icon:<Construction/>},{title:"Segmen pekerjaan",desc:"Daftar segmen, bobot, volume, satuan, dan target penyelesaian.",icon:<Database/>},{title:"Item pekerjaan & HPS",desc:"Uraian pekerjaan, volume kontrak, harga satuan, dan nilai item.",icon:<Wallet/>},{title:"Dokumentasi lapangan",desc:"Foto progres, tanggal pengambilan, koordinat, dan keterangan lokasi.",icon:<Camera/>}].map(x=><div className="panel module-card" key={x.title}><div className="module-icon">{x.icon}</div><h2>{x.title}</h2><p>{x.desc}</p><span className="pill neutral">Menunggu konfigurasi data</span></div>)}</div>}
{section === "Master data" && (
  <div className="panel">
    <div className="panel-head">
      <div>
        <h2>Segmen pekerjaan</h2>
        <p>Kelola data segmen proyek melalui Supabase.</p>
      </div>
      <span className="pill success">
        {segments.length} segmen
      </span>
    </div>

    <form onSubmit={saveSegment}>
      <div className="form-grid">
        <label>
          Nama segmen
          <input
            required
            value={segmentName}
            onChange={e => setSegmentName(e.target.value)}
            placeholder="Contoh: Segmen 15"
          />
        </label>

        <label>
          Bobot (%)
          <input
            type="number"
            min="0"
            max="100"
            step="0.0001"
            value={segmentWeight}
            onChange={e => setSegmentWeight(e.target.value)}
          />
        </label>

        <label>
          Volume kontrak
          <input
            type="number"
            min="0"
            step="any"
            value={segmentVolume}
            onChange={e => setSegmentVolume(e.target.value)}
            placeholder="Masukkan volume"
          />
        </label>

        <label>
          Satuan
          <input
            value={segmentUnit}
            onChange={e => setSegmentUnit(e.target.value)}
            placeholder="Contoh: m3, m, unit"
          />
        </label>
      </div>

      <div className="modal-actions">
        {editingSegmentId && (
          <button
            type="button"
            className="btn light"
            onClick={resetSegmentForm}
          >
            Batal edit
          </button>
        )}

        <button type="submit" className="btn primary">
          {editingSegmentId ? "Simpan perubahan" : "Tambah segmen"}
        </button>
      </div>
    </form>

    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Nama segmen</th>
            <th>Bobot (%)</th>
            <th>Volume</th>
            <th>Satuan</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {loadingSegments ? (
            <tr>
              <td colSpan={5}>Memuat data segmen...</td>
            </tr>
          ) : segments.length === 0 ? (
            <tr>
              <td colSpan={5}>Belum ada data segmen.</td>
            </tr>
          ) : (
            segments.map(segment => (
              <tr key={segment.id}>
                <td><b>{segment.name}</b></td>
                <td>{segment.weight ?? 0}</td>
                <td>{segment.contract_volume ?? "-"}</td>
                <td>{segment.unit ?? "-"}</td>
                <td>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn light small"
                      onClick={() => editSegment(segment)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn light small"
                      onClick={() => deleteSegment(segment.id)}
                    >
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>

    <button
      type="button"
      className="btn light"
      onClick={loadSegments}
    >
      Muat ulang data
    </button>
  </div>
)}
          {section === "Manajemen pengguna" && <div className="panel"><div className="panel-head"><div><h2>Peran dan hak akses</h2><p>Pengaturan akses berdasarkan tanggung jawab pengguna.</p></div></div><div className="role-list">{[{r:"Administrator",d:"Mengelola seluruh data, akun, dan pengaturan sistem."},{r:"Project Manager",d:"Memantau progres, memeriksa laporan, dan mengelola tindak lanjut."},{r:"Pengawas",d:"Menginput realisasi fisik, kendala, dan dokumentasi lapangan."},{r:"Owner",d:"Melihat dashboard, laporan, progres, dan ringkasan keuangan."}].map(x=><div key={x.r}><b>{x.r}</b><span>{x.d}</span><span className="pill neutral">Peran rancangan</span></div>)}</div><div className="callout"><Users size={18}/> Login dan pembatasan hak akses perlu diaktifkan melalui Supabase Auth sebelum digunakan bersama.</div></div>}
        </div>
      </section>

      {showIssueForm && <div className="modal-backdrop" onClick={() => setShowIssueForm(false)}><form className="modal" onSubmit={addIssue} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><h2>Laporkan kendala</h2><p>Tambahkan kendala pekerjaan lapangan.</p></div><button type="button" className="icon-button" onClick={() => setShowIssueForm(false)}><X/></button></div><label>Uraian kendala<input required value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Contoh: Material terlambat tiba"/></label><div className="form-grid"><label>Segmen<select value={newSegment} onChange={e=>setNewSegment(e.target.value)}>{Array.from({length:14},(_,i)=><option key={i}>Segmen {String(i+1).padStart(2,"0")}</option>)}</select></label><label>Prioritas<select value={newPriority} onChange={e=>setNewPriority(e.target.value)}><option>Rendah</option><option>Sedang</option><option>Tinggi</option></select></label></div><div className="modal-actions"><button type="button" className="btn light" onClick={()=>setShowIssueForm(false)}>Batal</button><button className="btn primary" type="submit">Simpan laporan</button></div></form></div>}
    </main>
  );
}

function Stat({title,value,sub,icon,tone}:{title:string;value:string;sub:string;icon:React.ReactNode;tone:string}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-title">{title}</div><div className="stat-value">{value}</div><div className="stat-sub">{sub}</div></div>;
}
function StatusRow({color,label,value}:{color:string;label:string;value:string|number}) {
  return <div className="status-row"><span className={`status-dot ${color}`}/><span>{label}</span><b>{value}</b></div>;
}
