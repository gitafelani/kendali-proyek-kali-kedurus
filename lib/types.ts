export type UserRole =
  | "Admin Sistem"
  | "Kontraktor"
  | "Konsultan Supervisi"
  | "PPK"
  | "Pimpinan";

export interface AppUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  email: string;
  wa: string;
}

export interface ProjectInfo {
  namaPaket: string;
  nomorKontrak: string;
  tanggalKontrak: string;
  nilaiKontrak: number;
  kontraktorPelaksana: string;
  konsultanSupervisi: string;
  ppk: string;
  satker: string;
  sumberDana: string;
  lokasi: string;
  tanggalSpmk: string;
  masaPelaksanaan: number;
  tahunAnggaran: string;
}

export interface SegmentMeta {
  code: string;
  group: string;
  name: string;
  itemCount: number;
}

export interface HpsItem {
  id: string;
  segmentCode: string;
  code: string;
  ahsp: string;
  description: string;
  volume: number;
  unit: string;
  unitPrice: number;
}

export type ReportStatus = "Draft" | "Diajukan" | "Diperiksa" | "Disetujui";

export interface WeeklyReport {
  week: number;
  status: ReportStatus;
  volumes: Record<string, number>; // itemId -> volume minggu ini
  submittedAt?: string;
  checkedAt?: string;
  approvedAt?: string;
}

export interface IssueReport {
  id: string;
  date: string;
  segmentCode: string;
  itemCode: string;
  category: "Ancaman" | "Gangguan" | "Hambatan" | "Tantangan";
  description: string;
  followedUpBy: string;
  status: "Belum ditindaklanjuti" | "Sedang ditindaklanjuti" | "Selesai";
}

export interface PhotoReport {
  id: string;
  date: string;
  segmentCode: string;
  stage: "Awal (0%)" | "Tengah (50%)" | "Akhir (100%)";
  caption: string;
  lat: number;
  lng: number;
  uploader: string;
  imageUrl: string;
}

export interface TerminPlan {
  id: string;
  stageName: string;
  targetDate: string;
  cumulativePercent: number;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
}

export interface NufrepAppState {
  projectInfo: ProjectInfo;
  planCurve: number[];
  hpsLocked: boolean;
  hpsItems: HpsItem[];
  weeklyReports: WeeklyReport[];
  issues: IssueReport[];
  photos: PhotoReport[];
  termins: TerminPlan[];
  users: AppUser[];
  logs: ActivityLog[];
}
