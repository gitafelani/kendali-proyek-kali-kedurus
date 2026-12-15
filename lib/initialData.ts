import { NufrepAppState, SegmentMeta, HpsItem } from "./types";

export const SEGMENTS: SegmentMeta[] = [
  {
    "code": "A",
    "group": "A · PEKERJAAN PERSIAPAN",
    "name": "PEKERJAAN PERSIAPAN",
    "itemCount": 5
  },
  {
    "code": "B",
    "group": "B · PEKERJAAN SMKK",
    "name": "PEKERJAAN SMKK",
    "itemCount": 1
  },
  {
    "code": "C.1",
    "group": "C · PEKERJAAN KALI KEDURUS (Ruas Jembatan Bangkingan s.d Babatan Pratama)",
    "name": "Pekerjaan Tanah",
    "itemCount": 9
  },
  {
    "code": "C.2",
    "group": "C · PEKERJAAN KALI KEDURUS (Ruas Jembatan Bangkingan s.d Babatan Pratama)",
    "name": "Pekerjaan Pemancangan",
    "itemCount": 11
  },
  {
    "code": "C.3",
    "group": "C · PEKERJAAN KALI KEDURUS (Ruas Jembatan Bangkingan s.d Babatan Pratama)",
    "name": "Pekerjaan Beton",
    "itemCount": 9
  },
  {
    "code": "C.5",
    "group": "C · PEKERJAAN KALI KEDURUS (Ruas Jembatan Bangkingan s.d Babatan Pratama)",
    "name": "Pekerjaan Lain-lain",
    "itemCount": 5
  },
  {
    "code": "D.1",
    "group": "D · PEKERJAAN KALI GENDONG KIRI (sebagai Long Storage)",
    "name": "Pekerjaan Tanah",
    "itemCount": 5
  },
  {
    "code": "D.2",
    "group": "D · PEKERJAAN KALI GENDONG KIRI (sebagai Long Storage)",
    "name": "Pekerjaan Revetment",
    "itemCount": 14
  },
  {
    "code": "D.3",
    "group": "D · PEKERJAAN KALI GENDONG KIRI (sebagai Long Storage)",
    "name": "Pekerjaan Beton",
    "itemCount": 5
  },
  {
    "code": "D.4",
    "group": "D · PEKERJAAN KALI GENDONG KIRI (sebagai Long Storage)",
    "name": "Pekerjaan Dewatering",
    "itemCount": 2
  },
  {
    "code": "D.5",
    "group": "D · PEKERJAAN KALI GENDONG KIRI (sebagai Long Storage)",
    "name": "Pekerjaan Lain-Lain",
    "itemCount": 3
  },
  {
    "code": "E.1",
    "group": "E · PEKERJAAN LANDSCAPE",
    "name": "Pekerjaan Tanah",
    "itemCount": 3
  },
  {
    "code": "E.1A",
    "group": "E · PEKERJAAN LANDSCAPE",
    "name": "Hardscape",
    "itemCount": 5
  },
  {
    "code": "E.2",
    "group": "E · PEKERJAAN LANDSCAPE",
    "name": "Softscape",
    "itemCount": 3
  },
  {
    "code": "F.1.1",
    "group": "F · REVITALISASI UTILITAS POMPA BOEZEM KEDURUS",
    "name": "Pekerjaan Pemancangan",
    "itemCount": 4
  },
  {
    "code": "F.1.2",
    "group": "F · REVITALISASI UTILITAS POMPA BOEZEM KEDURUS",
    "name": "Pekerjaan Beton",
    "itemCount": 4
  },
  {
    "code": "F.1.3",
    "group": "F · REVITALISASI UTILITAS POMPA BOEZEM KEDURUS",
    "name": "Pekerjaan Struktur",
    "itemCount": 20
  },
  {
    "code": "F.1.4",
    "group": "F · REVITALISASI UTILITAS POMPA BOEZEM KEDURUS",
    "name": "Pekerjaan Mekanikal Elektrikal",
    "itemCount": 7
  },
  {
    "code": "F.2.1",
    "group": "F · RUMAH POMPA BABATAN PRATAMA",
    "name": "Pekerjaan Tanah",
    "itemCount": 4
  },
  {
    "code": "F.2.2",
    "group": "F · RUMAH POMPA BABATAN PRATAMA",
    "name": "Pekerjaan Pemancangan",
    "itemCount": 14
  },
  {
    "code": "F.2.3",
    "group": "F · RUMAH POMPA BABATAN PRATAMA",
    "name": "Pekerjaan Beton",
    "itemCount": 6
  },
  {
    "code": "F.2.4",
    "group": "F · RUMAH POMPA BABATAN PRATAMA",
    "name": "Pekerjaan Struktur",
    "itemCount": 15
  },
  {
    "code": "F.2.5",
    "group": "F · RUMAH POMPA BABATAN PRATAMA",
    "name": "Pekerjaan Mekanikal Elektrikal",
    "itemCount": 6
  },
  {
    "code": "F.3.1",
    "group": "F · RUMAH POMPA BANGKINGAN KIRI",
    "name": "Pekerjaan Tanah",
    "itemCount": 4
  },
  {
    "code": "F.3.2",
    "group": "F · RUMAH POMPA BANGKINGAN KIRI",
    "name": "Pekerjaan Pemancangan",
    "itemCount": 14
  },
  {
    "code": "F.3.4",
    "group": "F · RUMAH POMPA BANGKINGAN KIRI",
    "name": "Pekerjaan Beton",
    "itemCount": 4
  },
  {
    "code": "F.3.5",
    "group": "F · RUMAH POMPA BANGKINGAN KIRI",
    "name": "Pekerjaan Struktur",
    "itemCount": 16
  },
  {
    "code": "F.3.6",
    "group": "F · RUMAH POMPA BANGKINGAN KIRI",
    "name": "Pekerjaan Mekanikal Elektrikal",
    "itemCount": 6
  }
];

const DEFAULT_ITEMS: HpsItem[] = [
  {
    "id": "A-1",
    "segmentCode": "A",
    "code": "A.1",
    "ahsp": "",
    "description": "Mobilisasi",
    "volume": 1.0,
    "unit": "ls",
    "unitPrice": 230000000.0
  },
  {
    "id": "A-2",
    "segmentCode": "A",
    "code": "A.2",
    "ahsp": "",
    "description": "1m2 Stake out Posisi trase saluran/Infrastruktur (Baru) di Lapangan",
    "volume": 189899.402,
    "unit": "m2",
    "unitPrice": 5733.9744
  },
  {
    "id": "A-3",
    "segmentCode": "A",
    "code": "*A.2",
    "ahsp": "",
    "description": "1m2 Stake out Posisi trase saluran/Infrastruktur (Baru) di Lapangan",
    "volume": 66687.59313999998,
    "unit": "m2",
    "unitPrice": 5657.63
  },
  {
    "id": "A-4",
    "segmentCode": "A",
    "code": "A.3",
    "ahsp": "",
    "description": "Pasangan 1 m Profil Melintang Galian",
    "volume": 10450.979000000001,
    "unit": "m",
    "unitPrice": 26553.34
  },
  {
    "id": "A-5",
    "segmentCode": "A",
    "code": "A.4",
    "ahsp": "",
    "description": "Fasilitas (Terdiri dari direksikeet, bengkel, laboratorium, dan papan nama)",
    "volume": 1.0,
    "unit": "ls",
    "unitPrice": 148857881.25
  },
  {
    "id": "B-1",
    "segmentCode": "B",
    "code": "B.1",
    "ahsp": "",
    "description": "Penyelenggaraan Instrumen K3",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 1899988689.17
  },
  {
    "id": "C.1-1",
    "segmentCode": "C.1",
    "code": "C.1.1",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 2,64)m dimuat ke DT dengan exca. Std",
    "volume": 4598.930286700003,
    "unit": "m3",
    "unitPrice": 6582.1328571428585
  },
  {
    "id": "C.1-2",
    "segmentCode": "C.1",
    "code": "C.1.2",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 5,4)m dimuat ke DT dengan exca. L.A",
    "volume": 74751.87883158184,
    "unit": "m3",
    "unitPrice": 13499.445535714287
  },
  {
    "id": "C.1-3",
    "segmentCode": "C.1",
    "code": "C.1.3",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 2,64)m dimuat ke DT dengan exca. Std dan Ponton",
    "volume": 14709.290509152732,
    "unit": "m3",
    "unitPrice": 13498.960357142858
  },
  {
    "id": "C.1-4",
    "segmentCode": "C.1",
    "code": "C.1.4",
    "ahsp": "",
    "description": "Timbunan Kembali bekas Galian dengan Alat Berat (Tanpa Pemadatan)",
    "volume": 38044.68028357001,
    "unit": "m3",
    "unitPrice": 3926.1612620508326
  },
  {
    "id": "C.1-5",
    "segmentCode": "C.1",
    "code": "*D.1.3",
    "ahsp": "",
    "description": "Pembuangan material yang tidak terpakai dimuat ke DT dan diangkut ke dumpsite (Jarak 2km)",
    "volume": 10696.846611863544,
    "unit": "m3",
    "unitPrice": 22991.93
  },
  {
    "id": "C.1-6",
    "segmentCode": "C.1",
    "code": "*F.3.1.3",
    "ahsp": "",
    "description": "Pembuangan material yang tidak terpakai dimuat ke DT dan diangkut ke dumpsite (jarak 1km)",
    "volume": 16927.540881938497,
    "unit": "m3",
    "unitPrice": 15912.99
  },
  {
    "id": "C.1-7",
    "segmentCode": "C.1",
    "code": "C.1.5",
    "ahsp": "",
    "description": "Penghamparan, perataan dan pemadatan tanah ringan (standar proctor)",
    "volume": 0.0,
    "unit": "m3",
    "unitPrice": 8808.85342857143
  },
  {
    "id": "C.1-8",
    "segmentCode": "C.1",
    "code": "C.1.6",
    "ahsp": "",
    "description": "1 m3 urukan tanah biasa atau tanah liat berpasir tanpa pemadatan secara manual",
    "volume": 0.0,
    "unit": "m3",
    "unitPrice": 313995.0
  },
  {
    "id": "C.1-9",
    "segmentCode": "C.1",
    "code": "E.1.3",
    "ahsp": "",
    "description": "1 m3 Penghamparan, perataan, dan pemadatan Limestone (Secara Mekanis)",
    "volume": 9432.603407034656,
    "unit": "m3",
    "unitPrice": 300707.36
  },
  {
    "id": "C.2-1",
    "segmentCode": "C.2",
    "code": "C.2.1",
    "ahsp": "",
    "description": "Pengadaan CCSP W.450 x 1000 x 12000",
    "volume": 6306.0,
    "unit": "bh",
    "unitPrice": 14163617.1875
  },
  {
    "id": "C.2-2",
    "segmentCode": "C.2",
    "code": "C.2.2",
    "ahsp": "",
    "description": "Per m penetrasi turap beton pre-cast W-450",
    "volume": 56754.0,
    "unit": "m",
    "unitPrice": 180654.06857142856
  },
  {
    "id": "C.2-3",
    "segmentCode": "C.2",
    "code": "C.2.3",
    "ahsp": "",
    "description": "Per-1 x potong Tiang pancang beton W-450",
    "volume": 6306.0,
    "unit": "potong",
    "unitPrice": 249180.668
  },
  {
    "id": "C.2-4",
    "segmentCode": "C.2",
    "code": "C.2.4",
    "ahsp": "",
    "description": "Pengadaan Tiang Pancang D.400 L.12000 bottom",
    "volume": 1157.0,
    "unit": "bh",
    "unitPrice": 4746040.234375
  },
  {
    "id": "C.2-5",
    "segmentCode": "C.2",
    "code": "C.2.5",
    "ahsp": "",
    "description": "Pengadaan Tiang Pancang D.400 L.12000 upper",
    "volume": 960.0,
    "unit": "bh",
    "unitPrice": 4706440.234375
  },
  {
    "id": "C.2-6",
    "segmentCode": "C.2",
    "code": "C.2.6",
    "ahsp": "",
    "description": "(DDH) Per-m penetrasi tiang beton spun diameter 40 7,5 cm",
    "volume": 24804.0,
    "unit": "m",
    "unitPrice": 149359.13142857142
  },
  {
    "id": "C.2-7",
    "segmentCode": "C.2",
    "code": "C.2.7",
    "ahsp": "",
    "description": "per-1 x potong tiang pancang beton diameter 40 cm atau persegi 40 cm",
    "volume": 1157.0,
    "unit": "potong",
    "unitPrice": 218460.0
  },
  {
    "id": "C.2-8",
    "segmentCode": "C.2",
    "code": "C.2.8",
    "ahsp": "",
    "description": "Pengadaan Spun Pile Upper 8 m",
    "volume": 197.0,
    "unit": "bh",
    "unitPrice": 3616000.0
  },
  {
    "id": "C.2-9",
    "segmentCode": "C.2",
    "code": "C.2.9",
    "ahsp": "",
    "description": "Pengadaan Mini Pile 25 x 25 x 600",
    "volume": 1219.0,
    "unit": "bh",
    "unitPrice": 1446000.0
  },
  {
    "id": "C.2-10",
    "segmentCode": "C.2",
    "code": "*D.2.5",
    "ahsp": "",
    "description": "(DDH) Per m penetrasi Tiang Beton diameter 25 cm atau Kotak 25 x 25 cm",
    "volume": 6948.3,
    "unit": "m",
    "unitPrice": 74944.71
  },
  {
    "id": "C.2-11",
    "segmentCode": "C.2",
    "code": "D.2.11",
    "ahsp": "",
    "description": "1 m’ Pasangan Pipa Suling-Suling",
    "volume": 743.3209999999999,
    "unit": "m",
    "unitPrice": 53097.42
  },
  {
    "id": "C.3-1",
    "segmentCode": "C.3",
    "code": "C.3.1",
    "ahsp": "",
    "description": "1 m3 Pengecoran Beton menggunakan Ready Mixed Fc 25",
    "volume": 10123.43901504,
    "unit": "m3",
    "unitPrice": 1095765.0
  },
  {
    "id": "C.3-2",
    "segmentCode": "C.3",
    "code": "*C.3.1",
    "ahsp": "",
    "description": "1 m3 Pengecoran Beton menggunakan Ready Mixed Fc 25",
    "volume": 0.0,
    "unit": "m3",
    "unitPrice": 1179915.0
  },
  {
    "id": "C.3-3",
    "segmentCode": "C.3",
    "code": "C.3.2",
    "ahsp": "",
    "description": "1 m2 Bekisting biasa untuk fondasi dan sloof beton dengan multiplek 12 mm atau 18 mm",
    "volume": 34597.2522,
    "unit": "m2",
    "unitPrice": 155705.0
  },
  {
    "id": "C.3-4",
    "segmentCode": "C.3",
    "code": "C.3.3",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, dan sloof untuk BjTP diameter kurang dari 12 mm, cara Manual",
    "volume": 37649.803,
    "unit": "kg",
    "unitPrice": 13129.6
  },
  {
    "id": "C.3-5",
    "segmentCode": "C.3",
    "code": "*C.3.3",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, dan sloof untuk BjTP diameter kurang dari 12 mm, cara Manual",
    "volume": 0.0,
    "unit": "kg",
    "unitPrice": 15037.000000000002
  },
  {
    "id": "C.3-6",
    "segmentCode": "C.3",
    "code": "C.3.4",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, sloof, dan shearwall untuk BjTP diameter lebih dari sama dengan 12 mm, cara semi mekanis",
    "volume": 774752.7454695662,
    "unit": "kg",
    "unitPrice": 20851.6
  },
  {
    "id": "C.3-7",
    "segmentCode": "C.3",
    "code": "*C.3.4",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, sloof, dan shearwall untuk BjTP diameter lebih dari sama dengan 12 mm, cara semi mekanis",
    "volume": 0.0,
    "unit": "kg",
    "unitPrice": 24722.500000000004
  },
  {
    "id": "C.3-8",
    "segmentCode": "C.3",
    "code": "C.3.5",
    "ahsp": "",
    "description": "1 m2 Pemasangan Rubber Joint",
    "volume": 549.9548330833334,
    "unit": "m2",
    "unitPrice": 97015.49
  },
  {
    "id": "C.3-9",
    "segmentCode": "C.3",
    "code": "C.3.6",
    "ahsp": "",
    "description": "1 m2 Bekisting Ekpose Dinding Beton dengan Multiflex 18 mm",
    "volume": 10014.529183999999,
    "unit": "m2",
    "unitPrice": 259526.24292571432
  },
  {
    "id": "C.5-1",
    "segmentCode": "C.5",
    "code": "C.5.1",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pintu Angkat/Klep",
    "volume": 17.0,
    "unit": "bh",
    "unitPrice": 66000000.0
  },
  {
    "id": "C.5-2",
    "segmentCode": "C.5",
    "code": "C.5.2",
    "ahsp": "",
    "description": "1 m2 Pemasangan Bar Screen",
    "volume": 34.0,
    "unit": "m2",
    "unitPrice": 964700.0
  },
  {
    "id": "C.5-3",
    "segmentCode": "C.5",
    "code": "C.5.3",
    "ahsp": "",
    "description": "Pasangan 1 m U-Ditch 150x100x120 cm, 1.658 kg (dengan seal karet)",
    "volume": 85.0,
    "unit": "bh",
    "unitPrice": 4162838.901571429
  },
  {
    "id": "C.5-4",
    "segmentCode": "C.5",
    "code": "C.5.4",
    "ahsp": "",
    "description": "Pembuatan dan Pemasangan 1 m2 Railing Besi Pengaman Tinggi 1,2 m",
    "volume": 3364.0,
    "unit": "m",
    "unitPrice": 732766.32
  },
  {
    "id": "C.5-5",
    "segmentCode": "C.5",
    "code": "C.5.5",
    "ahsp": "",
    "description": "Pagar Rumija Tipe 3 (BRC) (9.2.(30c))",
    "volume": 120.0,
    "unit": "m",
    "unitPrice": 1017118.51
  },
  {
    "id": "D.1-1",
    "segmentCode": "D.1",
    "code": "D.1.1",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 2,64)m dimuat ke DT dengan exca. Std",
    "volume": 70355.077021025,
    "unit": "m3",
    "unitPrice": 6582.1328571428585
  },
  {
    "id": "D.1-2",
    "segmentCode": "D.1",
    "code": "D.1.2",
    "ahsp": "",
    "description": "Timbunan Kembali bekas Galian dengan Alat Berat (Tanpa Pemadatan)",
    "volume": 27771.4190624325,
    "unit": "m3",
    "unitPrice": 3926.1612620508326
  },
  {
    "id": "D.1-3",
    "segmentCode": "D.1",
    "code": "D.1.3",
    "ahsp": "",
    "description": "Pembuangan material yang tidak terpakai dimuat ke DT dan diangkut ke dumpsite (Jarak 2km)",
    "volume": 6299.2334300925,
    "unit": "m3",
    "unitPrice": 23709.884
  },
  {
    "id": "D.1-4",
    "segmentCode": "D.1",
    "code": "*F.3.1.3",
    "ahsp": "",
    "description": "Pembuangan material yang tidak terpakai dimuat ke DT dan diangkut ke dumpsite (jarak 1km)",
    "volume": 9837.514321250004,
    "unit": "m3",
    "unitPrice": 15912.99
  },
  {
    "id": "D.1-5",
    "segmentCode": "D.1",
    "code": "*F.3.1.3",
    "ahsp": "",
    "description": "Pembuangan material yang tidak terpakai dimuat ke DT dan diangkut ke dumpsite (jarak 1km)",
    "volume": 54837.94205731253,
    "unit": "m3",
    "unitPrice": 0.0
  },
  {
    "id": "D.2-1",
    "segmentCode": "D.2",
    "code": "D.2.1",
    "ahsp": "",
    "description": "Geocell",
    "volume": 14559.304473,
    "unit": "m2",
    "unitPrice": 262317.2985714286
  },
  {
    "id": "D.2-2",
    "segmentCode": "D.2",
    "code": "D.2.2",
    "ahsp": "",
    "description": "Pengadaan 1 buah panel beton pracetak untuk saluran secara mekanis T-Shape 1500",
    "volume": 5639.0,
    "unit": "bh",
    "unitPrice": 4352091.5625
  },
  {
    "id": "D.2-3",
    "segmentCode": "D.2",
    "code": "D.2.3",
    "ahsp": "",
    "description": "Pemasangan 1 buah panel beton pracetak untuk saluran secara mekanis (T-Shape)",
    "volume": 5639.0,
    "unit": "bh",
    "unitPrice": 111975.28099999999
  },
  {
    "id": "D.2-4",
    "segmentCode": "D.2",
    "code": "D.2.4",
    "ahsp": "",
    "description": "Pengadaan Tiang beton persegi 20 X 20 x 300",
    "volume": 5639.0,
    "unit": "bh",
    "unitPrice": 715106.216931217
  },
  {
    "id": "D.2-5",
    "segmentCode": "D.2",
    "code": "D.2.5",
    "ahsp": "",
    "description": "(DDH) Per m penetrasi Tiang Beton diameter 20 cm atau Kotak 20 x 20 cm",
    "volume": 0.0,
    "unit": "m",
    "unitPrice": 106249.97428571428
  },
  {
    "id": "D.2-6",
    "segmentCode": "D.2",
    "code": "D.2.6",
    "ahsp": "",
    "description": "1 m2 pasangan Geotekstile (Land Base)",
    "volume": 14559.304473,
    "unit": "m2",
    "unitPrice": 48812.280000000006
  },
  {
    "id": "D.2-7",
    "segmentCode": "D.2",
    "code": "D.2.7",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Box Culvert Top Ukuran 250x125x120 cm",
    "volume": 15.0,
    "unit": "bh",
    "unitPrice": 10982042.5
  },
  {
    "id": "D.2-8",
    "segmentCode": "D.2",
    "code": "D.2.8",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Box Culvert Bottom Ukuran 250x125x120 cm",
    "volume": 15.0,
    "unit": "bh",
    "unitPrice": 11285605.968999999
  },
  {
    "id": "D.2-9",
    "segmentCode": "D.2",
    "code": "D.2.9",
    "ahsp": "",
    "description": "Pengadaan tiang pancang cerucuk bambu dia 8-10 cm",
    "volume": 90224.0,
    "unit": "m'",
    "unitPrice": 8950.0
  },
  {
    "id": "D.2-10",
    "segmentCode": "D.2",
    "code": "D.2.10",
    "ahsp": "",
    "description": "Per-m' penetrasi tiang pancang cerucuk dolken/bambu/kayu dia 8-10 cm",
    "volume": 90224.0,
    "unit": "m'",
    "unitPrice": 7591.14
  },
  {
    "id": "D.2-11",
    "segmentCode": "D.2",
    "code": "D.2.11",
    "ahsp": "",
    "description": "(DDH) Per-m' penetrasi Tiang Beton ø 20 cm atau Persegi 20 cm",
    "volume": 15789.199999999997,
    "unit": "m'",
    "unitPrice": 52261.471428571436
  },
  {
    "id": "D.2-12",
    "segmentCode": "D.2",
    "code": "D.2.12",
    "ahsp": "",
    "description": "1 m’ Pasangan Pipa Suling-Suling",
    "volume": 1127.8,
    "unit": "m'",
    "unitPrice": 53097.42
  },
  {
    "id": "D.2-13",
    "segmentCode": "D.2",
    "code": "D.2.13",
    "ahsp": "",
    "description": "Pengadaan Mini Pile 25x 25 x 600",
    "volume": 91.0,
    "unit": "bh",
    "unitPrice": 1446000.0
  },
  {
    "id": "D.2-14",
    "segmentCode": "D.2",
    "code": "D.2.14",
    "ahsp": "",
    "description": "(DDH) Per-m' penetrasi Tiang Beton ø 25 cm atau Persegi 25 cm",
    "volume": 518.7,
    "unit": "m",
    "unitPrice": 74944.71
  },
  {
    "id": "D.3-1",
    "segmentCode": "D.3",
    "code": "D.3.1",
    "ahsp": "",
    "description": "1 m3 Beton Ready Mixed dicorkan secara manual Fc 25",
    "volume": 1679.3078700000003,
    "unit": "m3",
    "unitPrice": 1095765.0
  },
  {
    "id": "D.3-2",
    "segmentCode": "D.3",
    "code": "D.3.2",
    "ahsp": "",
    "description": "1 m2 Beklsting biasa untuk fondasi dan sloof beton dengan multiplek 12 mm atau 18 mm",
    "volume": 5284.337460500001,
    "unit": "m2",
    "unitPrice": 155705.0
  },
  {
    "id": "D.3-3",
    "segmentCode": "D.3",
    "code": "D.3.3",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, dan sloof untuk BjTP diameter kurang dari 12 mm, cara Manual",
    "volume": 67557.148,
    "unit": "kg",
    "unitPrice": 13129.6
  },
  {
    "id": "D.3-4",
    "segmentCode": "D.3",
    "code": "D.3.4",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, sloof, dan shearwall untuk BjTP diameter lebih dari sama dengan 12 mm, cara Semi mekanis",
    "volume": 152203.10110160176,
    "unit": "kg",
    "unitPrice": 20851.6
  },
  {
    "id": "D.3-5",
    "segmentCode": "D.3",
    "code": "C.3.5",
    "ahsp": "",
    "description": "1 m2 Pemasangan Rubber Joint",
    "volume": 14.44,
    "unit": "m2",
    "unitPrice": 97015.49
  },
  {
    "id": "D.4-1",
    "segmentCode": "D.4",
    "code": "D.4.1",
    "ahsp": "",
    "description": "1 Buah Kistdam pasir/tanah, karung plastik/bagor/goni (sebesar karung beras 25kg) 43 x 65 cm",
    "volume": 150.0,
    "unit": "buah",
    "unitPrice": 22209.0
  },
  {
    "id": "D.4-2",
    "segmentCode": "D.4",
    "code": "D.4.2",
    "ahsp": "",
    "description": "Pengoperasian 1 buah pompa air perjam kapasitas 10L/s pada head suction 3m dan discharge 10 m out 4",
    "volume": 100.0,
    "unit": "jam",
    "unitPrice": 33935.0
  },
  {
    "id": "D.5-1",
    "segmentCode": "D.5",
    "code": "D.5.1",
    "ahsp": "",
    "description": "Bongkar 1 m3 beton dengan Jack hammer drill 2,5 KW + Genset 5 KW",
    "volume": 800.39,
    "unit": "m3",
    "unitPrice": 60027.0
  },
  {
    "id": "D.5-2",
    "segmentCode": "D.5",
    "code": "D.5.2",
    "ahsp": "",
    "description": "Penanaman 1 m2 Rumput, Rumput Gajah (Pennisetum Purpureum)",
    "volume": 0.0,
    "unit": "m2",
    "unitPrice": 76382.35
  },
  {
    "id": "D.5-3",
    "segmentCode": "D.5",
    "code": "D.5.3",
    "ahsp": "",
    "description": "Penanaman 1 m2 Penutup Tanah, Kacang Hias (Arachis Pintoi ), 25 Buah/ m2, Polybag 0.5 L",
    "volume": 14559.304473,
    "unit": "m2",
    "unitPrice": 95318.85
  },
  {
    "id": "E.1-1",
    "segmentCode": "E.1",
    "code": "E.1.1",
    "ahsp": "",
    "description": "1 m3 urukan tanah biasa atau tanah liat berpasir tanpa pemadatan secara manual",
    "volume": 0.0,
    "unit": "m3",
    "unitPrice": 313995.0
  },
  {
    "id": "E.1-2",
    "segmentCode": "E.1",
    "code": "E.1.2",
    "ahsp": "",
    "description": "Penghamparan, perataan dan pemadatan tanah (standar proctor)",
    "volume": 0.0,
    "unit": "m3",
    "unitPrice": 8808.85342857143
  },
  {
    "id": "E.1-3",
    "segmentCode": "E.1",
    "code": "E.1.3",
    "ahsp": "",
    "description": "1 m3 Penghamparan, perataan, dan pemadatan Limestone (Secara Mekanis)",
    "volume": 7593.8324299999995,
    "unit": "m3",
    "unitPrice": 300707.36
  },
  {
    "id": "E.1A-1",
    "segmentCode": "E.1A",
    "code": "E.1.1",
    "ahsp": "",
    "description": "Pemasangan 1 m3 paving block ( block beton) natural tebal 6 cm fc 25 Mpa dan pengunci topi uskup untuk jalan akses/penghubung lecara manual",
    "volume": 25303.8142,
    "unit": "m2",
    "unitPrice": 176863.5
  },
  {
    "id": "E.1A-2",
    "segmentCode": "E.1A",
    "code": "E.1.2",
    "ahsp": "",
    "description": "Pemasangan 1 Unit Lampu PJU Kawasan LED 50 watt + Solar cell + Tiang 6-7M (single pool)",
    "volume": 173.0,
    "unit": "bh",
    "unitPrice": 7122343.8
  },
  {
    "id": "E.1A-3",
    "segmentCode": "E.1A",
    "code": "F.2.4.12",
    "ahsp": "",
    "description": "Pemasangan 1 m kanstin tebal 10x20x40 dengan kupingan untuk jalan lingkungan (jalan lokal)",
    "volume": 3746.219,
    "unit": "m",
    "unitPrice": 84555.09857142858
  },
  {
    "id": "E.1A-4",
    "segmentCode": "E.1A",
    "code": "E.1.3",
    "ahsp": "",
    "description": "1 m’ Buis Beton 1/2 D 30 - 100 cm",
    "volume": 3437.76,
    "unit": "m",
    "unitPrice": 199473.03
  },
  {
    "id": "E.1A-5",
    "segmentCode": "E.1A",
    "code": "E.1.4",
    "ahsp": "",
    "description": "Pengadaan 1 Unit Bak Kontrol Precast 50 cm x 50 cm Tinggi 50 cm",
    "volume": 37.0,
    "unit": "bh",
    "unitPrice": 726000.0
  },
  {
    "id": "E.2-1",
    "segmentCode": "E.2",
    "code": "E.2.1",
    "ahsp": "",
    "description": "Penanaman 1 m2 Rumput, Rumput Gajah (Pennisetum Purpureum)",
    "volume": 0.0,
    "unit": "m2",
    "unitPrice": 0.0
  },
  {
    "id": "E.2-2",
    "segmentCode": "E.2",
    "code": "E.2.2",
    "ahsp": "",
    "description": "Penanaman 1 Buah Pohon Sedang Tabebuya Diameter 3-5 cm Tinggi 3-4 m Polybag 50 L",
    "volume": 350.0,
    "unit": "bh",
    "unitPrice": 1112142.35
  },
  {
    "id": "E.2-3",
    "segmentCode": "E.2",
    "code": "E.2.3",
    "ahsp": "",
    "description": "Penanaman 1 m2 Rumput, Rumput Gajah Mini ( Axonopus Compressus )",
    "volume": 15879.720648915203,
    "unit": "m2",
    "unitPrice": 71865.83
  },
  {
    "id": "F.1.1-1",
    "segmentCode": "F.1.1",
    "code": "F.1.1.1",
    "ahsp": "",
    "description": "Pengadaan Tiang Pancang D.400 L.12000 bottom",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 4746040.234375
  },
  {
    "id": "F.1.1-2",
    "segmentCode": "F.1.1",
    "code": "F.1.1.2",
    "ahsp": "",
    "description": "Pengadaan Tiang Pancang D.400 L.12000 upper",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 4706440.234375
  },
  {
    "id": "F.1.1-3",
    "segmentCode": "F.1.1",
    "code": "F.1.1.3",
    "ahsp": "",
    "description": "(DDH) Per-m penetrasi tiang beton spun diameter 40 7,5 cm",
    "volume": 0.0,
    "unit": "m",
    "unitPrice": 149359.13142857142
  },
  {
    "id": "F.1.1-4",
    "segmentCode": "F.1.1",
    "code": "F.1.1.4",
    "ahsp": "",
    "description": "per-1 x potong tiang pancang beton diameter 40 cm atau persegi 40 cm",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 218460.0
  },
  {
    "id": "F.1.2-1",
    "segmentCode": "F.1.2",
    "code": "F.1.2.1",
    "ahsp": "",
    "description": "1 m3 Pengecoran Beton menggunakan Ready Mixed Fc 25",
    "volume": 22.52595,
    "unit": "m3",
    "unitPrice": 1095765.0
  },
  {
    "id": "F.1.2-2",
    "segmentCode": "F.1.2",
    "code": "F.1.2.2",
    "ahsp": "",
    "description": "1 m2 Bekisting biasa untuk fondasi dan sloof beton dengan multiplek 12 mm atau 18 mm (TP)",
    "volume": 203.64780000000002,
    "unit": "m2",
    "unitPrice": 155705.0
  },
  {
    "id": "F.1.2-3",
    "segmentCode": "F.1.2",
    "code": "F.1.2.3",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, dan sloof untuk BjTP diameter kurang dari 12 mm, cara Manual",
    "volume": 1422.022,
    "unit": "kg",
    "unitPrice": 13129.6
  },
  {
    "id": "F.1.2-4",
    "segmentCode": "F.1.2",
    "code": "F.1.2.4",
    "ahsp": "",
    "description": "1 m3 Beton mutu rendah fc' 15 Mpa, Slump (10 ± 2,5) cm, agregat maks 19 mm secara manual",
    "volume": 15.2,
    "unit": "m3",
    "unitPrice": 1051912.17
  },
  {
    "id": "F.1.3-1",
    "segmentCode": "F.1.3",
    "code": "F.1.3.1",
    "ahsp": "",
    "description": "Pemasangan 1 m2 dinding bata merah tebal 1/2 batu campuran 1 SP 6 PP",
    "volume": 273.24,
    "unit": "m2",
    "unitPrice": 164807.13333333336
  },
  {
    "id": "F.1.3-2",
    "segmentCode": "F.1.3",
    "code": "F.1.3.2",
    "ahsp": "",
    "description": "Pemasangan 1 m2 plesteran 1 SP 3 PP Tebal 15 mm",
    "volume": 714.4200000000001,
    "unit": "m2",
    "unitPrice": 93469.75
  },
  {
    "id": "F.1.3-3",
    "segmentCode": "F.1.3",
    "code": "F.1.3.3",
    "ahsp": "",
    "description": "Pemasangan 1m2 acian",
    "volume": 2581.766,
    "unit": "m2",
    "unitPrice": 79676.85
  },
  {
    "id": "F.1.3-4",
    "segmentCode": "F.1.3",
    "code": "*F.1.3.3",
    "ahsp": "",
    "description": "Pemasangan 1m2 acian",
    "volume": 684.69726776659,
    "unit": "m2",
    "unitPrice": 79266.4
  },
  {
    "id": "F.1.3-5",
    "segmentCode": "F.1.3",
    "code": "F.1.3.4",
    "ahsp": "",
    "description": "Pengecatan 1 m2 tembok baru eksterior (1 Lapis Cat dasar , 2 Lapis Cat Penutup)",
    "volume": 992.068,
    "unit": "m2",
    "unitPrice": 62211.56333333334
  },
  {
    "id": "F.1.3-6",
    "segmentCode": "F.1.3",
    "code": "*F.1.3.4",
    "ahsp": "",
    "description": "Pengecatan 1 m2 tembok baru eksterior (1 Lapis Cat dasar , 2 Lapis Cat Penutup)",
    "volume": 675.8448999999999,
    "unit": "m2",
    "unitPrice": 61097.37
  },
  {
    "id": "F.1.3-7",
    "segmentCode": "F.1.3",
    "code": "F.1.3.5",
    "ahsp": "",
    "description": "Pengecatan 1 m2 tembok baru interior (1 Lapis Cat dasar , 2 Lapis Cat Penutup)",
    "volume": 1598.5503677665934,
    "unit": "m2",
    "unitPrice": 57009.223333333335
  },
  {
    "id": "F.1.3-8",
    "segmentCode": "F.1.3",
    "code": "F.1.3.6",
    "ahsp": "",
    "description": "Pembuatan dan Pemasangan 1 m2 Pintu Besi Pelat Baja tebal 2 mm Rangkap, Rangka Baja Siku",
    "volume": 0.0,
    "unit": "m2",
    "unitPrice": 1984510.0
  },
  {
    "id": "F.1.3-9",
    "segmentCode": "F.1.3",
    "code": "F.1.3.7",
    "ahsp": "",
    "description": "Pembuatan dan Pemasangan 1 m Railing Besi Pengaman Tinggi 1,2 m",
    "volume": 104.43900000000001,
    "unit": "m",
    "unitPrice": 732766.32
  },
  {
    "id": "F.1.3-10",
    "segmentCode": "F.1.3",
    "code": "F.1.3.8",
    "ahsp": "",
    "description": "Bongkar 1 m3 beton dengan Jack hammer drill 2,5 KW + Genset 5 KW",
    "volume": 12.689999999999998,
    "unit": "m3",
    "unitPrice": 60027.0
  },
  {
    "id": "F.1.3-11",
    "segmentCode": "F.1.3",
    "code": "F.1.3.9",
    "ahsp": "",
    "description": "Pengecatan 1 m2 Cat Epoxy Tebal 2 mm",
    "volume": 377.80162500000006,
    "unit": "m2",
    "unitPrice": 190006.66666666666
  },
  {
    "id": "F.1.3-12",
    "segmentCode": "F.1.3",
    "code": "F.1.3.10",
    "ahsp": "",
    "description": "Pelapisan 1 m2 Waterprofing Semen Base",
    "volume": 440.0,
    "unit": "m2",
    "unitPrice": 75440.75
  },
  {
    "id": "F.1.3-13",
    "segmentCode": "F.1.3",
    "code": "*F.1.3.10",
    "ahsp": "",
    "description": "Pelapisan 1 m2 Waterprofing Semen Base",
    "volume": 2.31999999999994,
    "unit": "m2",
    "unitPrice": 70000.85
  },
  {
    "id": "F.1.3-14",
    "segmentCode": "F.1.3",
    "code": "F.1.3.11",
    "ahsp": "",
    "description": "Pemasangan 1 m2 rolling door besi",
    "volume": 42.599999999999994,
    "unit": "m2",
    "unitPrice": 441888.81
  },
  {
    "id": "F.1.3-15",
    "segmentCode": "F.1.3",
    "code": "F.1.3.12",
    "ahsp": "",
    "description": "Pemasangan 1 m2 Jendela kaca tebal 6 mm rangka aluminium",
    "volume": 8.19375,
    "unit": "m2",
    "unitPrice": 725769.0
  },
  {
    "id": "F.1.3-16",
    "segmentCode": "F.1.3",
    "code": "F.1.3.13",
    "ahsp": "",
    "description": "Pemasangan 1 buah closet jongkok",
    "volume": 3.0,
    "unit": "bh",
    "unitPrice": 756552.01248
  },
  {
    "id": "F.1.3-17",
    "segmentCode": "F.1.3",
    "code": "F.1.3.14",
    "ahsp": "",
    "description": "Pemasangan 1 m pipa PVC D, DN 4",
    "volume": 102.2,
    "unit": "m",
    "unitPrice": 235614.5
  },
  {
    "id": "F.1.3-18",
    "segmentCode": "F.1.3",
    "code": "F.1.3.15",
    "ahsp": "",
    "description": "Pemasangan 1 m2 atap Genteng Pelentong Besar",
    "volume": 185.934,
    "unit": "m2",
    "unitPrice": 200942.5
  },
  {
    "id": "F.1.3-19",
    "segmentCode": "F.1.3",
    "code": "F.1.3.16",
    "ahsp": "",
    "description": "Pemasangan 1 m2 Atap pelana rangka atap baja ringan (canai dingin) profil c75",
    "volume": 162.2,
    "unit": "m2",
    "unitPrice": 469434.1666666666
  },
  {
    "id": "F.1.3-20",
    "segmentCode": "F.1.3",
    "code": "F.1.3.17",
    "ahsp": "",
    "description": "Pemasangan 1 m2 langit langit (plafon) serat Semen/GRC, Tebal 4 mm",
    "volume": 70.0,
    "unit": "m2",
    "unitPrice": 79825.35
  },
  {
    "id": "F.1.4-1",
    "segmentCode": "F.1.4",
    "code": "F.1.4.1",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pompa Electric Submersible Axial sebanyak 2 unit x Q = 3,5 m3/dt dan 1 unit x Q=2,5 m3/dt beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 16585518126.5
  },
  {
    "id": "F.1.4-2",
    "segmentCode": "F.1.4",
    "code": "F.1.2.2",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pompa Lumpur 50 lt/dt beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 1036175600.0
  },
  {
    "id": "F.1.4-3",
    "segmentCode": "F.1.4",
    "code": "F.1.2.3",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Rotary Screen beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 11730585735.0
  },
  {
    "id": "F.1.4-4",
    "segmentCode": "F.1.4",
    "code": "F.1.2.4",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pintu Elektrik beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 4180452000.0
  },
  {
    "id": "F.1.4-5",
    "segmentCode": "F.1.4",
    "code": "F.1.2.5",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Baru PLN 1.730 kVA beserta kelengkapannya",
    "volume": 0.0,
    "unit": "Ls",
    "unitPrice": 0.0
  },
  {
    "id": "F.1.4-6",
    "segmentCode": "F.1.4",
    "code": "*F.1.2.5",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Baru beserta kelengkapannya",
    "volume": 1.0,
    "unit": "LS",
    "unitPrice": 4601866487.5
  },
  {
    "id": "F.1.4-7",
    "segmentCode": "F.1.4",
    "code": "F.1.2.6",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Baru Genset 1.000 kVA beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 2575875000.0
  },
  {
    "id": "F.2.1-1",
    "segmentCode": "F.2.1",
    "code": "F.2.1.1",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 2,64)m dimuat ke DT dengan exca. Std",
    "volume": 0.0,
    "unit": "m3",
    "unitPrice": 6582.1328571428585
  },
  {
    "id": "F.2.1-2",
    "segmentCode": "F.2.1",
    "code": "F.2.1.2",
    "ahsp": "",
    "description": "1 m3 urukan tanah biasa atau tanah liat berpasir tanpa pemadatan secara manual",
    "volume": 387.37,
    "unit": "m3",
    "unitPrice": 313995.0
  },
  {
    "id": "F.2.1-3",
    "segmentCode": "F.2.1",
    "code": "F.2.1.3",
    "ahsp": "",
    "description": "Pembuangan material yang tidak terpakai dimuat ke DT dan diangkut ke dumpsite (Jarak 2km)",
    "volume": 1051.67,
    "unit": "m3",
    "unitPrice": 23709.884
  },
  {
    "id": "F.2.1-4",
    "segmentCode": "F.2.1",
    "code": "*C.1.2",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 5,4)m dimuat ke DT dengan exca. L.A",
    "volume": 2522.3368505835,
    "unit": "m3",
    "unitPrice": 13499.445535714287
  },
  {
    "id": "F.2.2-1",
    "segmentCode": "F.2.2",
    "code": "F.2.2.1",
    "ahsp": "",
    "description": "Pengadaan CCSP W.450 x 1000 x 12000",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 14163617.1875
  },
  {
    "id": "F.2.2-2",
    "segmentCode": "F.2.2",
    "code": "F.2.2.2",
    "ahsp": "",
    "description": "(VDP) Per m penetrasi turap beton tulang pre-cast W-450",
    "volume": 0.0,
    "unit": "m",
    "unitPrice": 180654.06857142856
  },
  {
    "id": "F.2.2-3",
    "segmentCode": "F.2.2",
    "code": "F.2.2.3",
    "ahsp": "",
    "description": "Per-1 x potong Tiang pancang beton W-450",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 249180.668
  },
  {
    "id": "F.2.2-4",
    "segmentCode": "F.2.2",
    "code": "F.2.2.4",
    "ahsp": "",
    "description": "Pengadaan Tiang pancang D.400 L.12000",
    "volume": 86.0,
    "unit": "bh",
    "unitPrice": 4746040.234375
  },
  {
    "id": "F.2.2-5",
    "segmentCode": "F.2.2",
    "code": "F.2.2.5",
    "ahsp": "",
    "description": "Pengadaan Tiang pancang D.400 L.12000",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 4706440.234375
  },
  {
    "id": "F.2.2-6",
    "segmentCode": "F.2.2",
    "code": "F.2.2.6",
    "ahsp": "",
    "description": "(DDH) Per-m penetrasi tiang beton spun diameter 40 7,5 cm",
    "volume": 989.0,
    "unit": "m",
    "unitPrice": 149359.13142857142
  },
  {
    "id": "F.2.2-7",
    "segmentCode": "F.2.2",
    "code": "F.2.2.7",
    "ahsp": "",
    "description": "per-1 x potong tiang pancang beton diameter 40 cm atau persegi 40 cm",
    "volume": 86.0,
    "unit": "bh",
    "unitPrice": 218460.0
  },
  {
    "id": "F.2.2-8",
    "segmentCode": "F.2.2",
    "code": "F.2.2.8",
    "ahsp": "",
    "description": "Pengadaan Mini Pile 20 X 20 x 300",
    "volume": 38.0,
    "unit": "bh",
    "unitPrice": 715106.216931217
  },
  {
    "id": "F.2.2-9",
    "segmentCode": "F.2.2",
    "code": "F.2.2.9",
    "ahsp": "",
    "description": "(DDH) Per m penetrasi Tiang Beton diameter 20 cm atau Persegi 20 x 20 cm",
    "volume": 104.5,
    "unit": "m",
    "unitPrice": 106249.97428571428
  },
  {
    "id": "F.2.2-10",
    "segmentCode": "F.2.2",
    "code": "F.2.2.10",
    "ahsp": "",
    "description": "Pengadaan SSP tipe II (Sewa)",
    "volume": 3564.0,
    "unit": "m",
    "unitPrice": 87500.0
  },
  {
    "id": "F.2.2-11",
    "segmentCode": "F.2.2",
    "code": "F.2.2.11",
    "ahsp": "",
    "description": "(VPD) Per-m' panjang penetrasi turap baja profil Larsen 400x100x10,5 mm, 48 kg/m' (Menggunakan Crane truck)",
    "volume": 3564.0,
    "unit": "m",
    "unitPrice": 93790.11
  },
  {
    "id": "F.2.2-12",
    "segmentCode": "F.2.2",
    "code": "F.2.2.12",
    "ahsp": "",
    "description": "Cabut dan Muat Turap Baja Profil 400x100x10,5 mm - 48 kg/m' ke DT",
    "volume": 297.0,
    "unit": "btg",
    "unitPrice": 18845.33
  },
  {
    "id": "F.2.2-13",
    "segmentCode": "F.2.2",
    "code": "F.2.2.13",
    "ahsp": "",
    "description": "Sewa Baja Profil",
    "volume": 50963.04,
    "unit": "kg",
    "unitPrice": 17875.44
  },
  {
    "id": "F.2.2-14",
    "segmentCode": "F.2.2",
    "code": "F.2.2.14",
    "ahsp": "",
    "description": "1 kg pabrikasi dan ereksi baja profil",
    "volume": 50963.04,
    "unit": "kg",
    "unitPrice": 18235.17
  },
  {
    "id": "F.2.3-1",
    "segmentCode": "F.2.3",
    "code": "F.2.3.1",
    "ahsp": "",
    "description": "1 m3 Pengecoran Beton menggunakan Ready Mixed Fc 25",
    "volume": 1107.46,
    "unit": "m3",
    "unitPrice": 1095765.0
  },
  {
    "id": "F.2.3-2",
    "segmentCode": "F.2.3",
    "code": "F.2.3.2",
    "ahsp": "",
    "description": "1 m2 Bekisting biasa untuk fondasi dan sloof beton dengan multiplek 12 mm atau 18 mm (TP)",
    "volume": 553.2611999999999,
    "unit": "m2",
    "unitPrice": 155705.0
  },
  {
    "id": "F.2.3-3",
    "segmentCode": "F.2.3",
    "code": "F.2.3.3",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, dan sloof untuk BjTP diameter kurang dari 12 mm, cara Manual",
    "volume": 24914.37,
    "unit": "kg",
    "unitPrice": 13129.6
  },
  {
    "id": "F.2.3-4",
    "segmentCode": "F.2.3",
    "code": "F.2.3.4",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, sloof, dan shearwall untuk BjTP diameter lebih dari sama dengan 12 mm, cara Semi mekanis",
    "volume": 68351.51,
    "unit": "kg",
    "unitPrice": 20851.6
  },
  {
    "id": "F.2.3-5",
    "segmentCode": "F.2.3",
    "code": "F.2.3.5",
    "ahsp": "",
    "description": "1 m2 Bekisting Expose Dinding Beton dengan Multiflex 18 mm",
    "volume": 1144.072,
    "unit": "m2",
    "unitPrice": 259526.24292571432
  },
  {
    "id": "F.2.3-6",
    "segmentCode": "F.2.3",
    "code": "F.2.3.6",
    "ahsp": "",
    "description": "1 m2 Bekisting expose pelat lantai beton dengan multiflex 18 mm (TP), JaTm 0,60 m",
    "volume": 164.39999999999998,
    "unit": "m2",
    "unitPrice": 225785.82148571432
  },
  {
    "id": "F.2.4-1",
    "segmentCode": "F.2.4",
    "code": "F.2.4.1",
    "ahsp": "",
    "description": "Pasangan 1 m U-Ditch 150x100x120 cm, 1.658 kg (dengan seal karet)",
    "volume": 4.0,
    "unit": "bh",
    "unitPrice": 4162838.901571429
  },
  {
    "id": "F.2.4-2",
    "segmentCode": "F.2.4",
    "code": "F.2.4.2",
    "ahsp": "",
    "description": "Pemasangan 1 m2 dinding bata merah tebal 1/2 batu campuran 1 SP 6 PP",
    "volume": 189.26,
    "unit": "m2",
    "unitPrice": 164807.13333333336
  },
  {
    "id": "F.2.4-3",
    "segmentCode": "F.2.4",
    "code": "F.2.4.3",
    "ahsp": "",
    "description": "Pemasangan 1 m2 plesteran 1 SP 3 PP Tebal 15 mm",
    "volume": 378.52,
    "unit": "m2",
    "unitPrice": 93469.75
  },
  {
    "id": "F.2.4-4",
    "segmentCode": "F.2.4",
    "code": "F.2.4.4",
    "ahsp": "",
    "description": "Pemasangan 1m2 acian",
    "volume": 378.52,
    "unit": "m2",
    "unitPrice": 79676.85
  },
  {
    "id": "F.2.4-5",
    "segmentCode": "F.2.4",
    "code": "F.2.4.5",
    "ahsp": "",
    "description": "Pemasangan 1 m2 Lantai Homogeneous Tile polish ukuran 60 x 60 (1SP 2PP)",
    "volume": 52.88,
    "unit": "m2",
    "unitPrice": 376926.55
  },
  {
    "id": "F.2.4-6",
    "segmentCode": "F.2.4",
    "code": "F.2.4.6",
    "ahsp": "",
    "description": "Pengecatan 1 m2 tembok baru eksterior (1 Lapis Cat dasar , 2 Lapis Cat Penutup)",
    "volume": 189.26,
    "unit": "m2",
    "unitPrice": 62211.56333333334
  },
  {
    "id": "F.2.4-7",
    "segmentCode": "F.2.4",
    "code": "F.2.4.7",
    "ahsp": "",
    "description": "Pengecatan 1 m2 tembok baru interior (1 Lapis Cat dasar , 2 Lapis Cat Penutup)",
    "volume": 189.26,
    "unit": "m2",
    "unitPrice": 57009.223333333335
  },
  {
    "id": "F.2.4-8",
    "segmentCode": "F.2.4",
    "code": "F.2.4.8",
    "ahsp": "",
    "description": "Pemasangan 1 m pipa PVC AW DN 1-1/2 (40mm)",
    "volume": 18.0,
    "unit": "m",
    "unitPrice": 55490.6
  },
  {
    "id": "F.2.4-9",
    "segmentCode": "F.2.4",
    "code": "F.2.4.9",
    "ahsp": "",
    "description": "Pemasangan 1 m pipa PVC D, DN 4",
    "volume": 28.0,
    "unit": "m",
    "unitPrice": 235614.5
  },
  {
    "id": "F.2.4-10",
    "segmentCode": "F.2.4",
    "code": "F.2.4.10",
    "ahsp": "",
    "description": "Pembuatan dan Pemasangan 1 m Railing Besi Pengaman Tinggi 1,2 m",
    "volume": 33.59,
    "unit": "m",
    "unitPrice": 732766.32
  },
  {
    "id": "F.2.4-11",
    "segmentCode": "F.2.4",
    "code": "F.2.4.11",
    "ahsp": "",
    "description": "Pemasangan 1 m3 paving block ( block beton) natural tebal 6 cm fc 25 Mpa dan pengunci topi uskup untuk jalan akses/penghubung lecara manual",
    "volume": 30.53,
    "unit": "m2",
    "unitPrice": 176863.5
  },
  {
    "id": "F.2.4-12",
    "segmentCode": "F.2.4",
    "code": "F.2.4.12",
    "ahsp": "",
    "description": "Pemasangan 1 m kanstin tebal 10x20x40 dengan kupingan untuk jalan lingkungan (jalan lokal)",
    "volume": 59.78,
    "unit": "m",
    "unitPrice": 84555.09857142858
  },
  {
    "id": "F.2.4-13",
    "segmentCode": "F.2.4",
    "code": "F.2.4.13",
    "ahsp": "",
    "description": "Pembuatan dan Pemasangan 1 m2 Pintu Besi Pelat Baja tebal 2 mm Rangkap, Rangka Baja Siku",
    "volume": 3.2,
    "unit": "m2",
    "unitPrice": 1984510.0
  },
  {
    "id": "F.2.4-14",
    "segmentCode": "F.2.4",
    "code": "F.2.4.14",
    "ahsp": "",
    "description": "Pemasangan 1 m2 Pintu Alumunium Strip Lebar 8 cm",
    "volume": 1.68,
    "unit": "m2",
    "unitPrice": 1875027.0
  },
  {
    "id": "F.2.4-15",
    "segmentCode": "F.2.4",
    "code": "F.2.4.15",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Papan Nama untuk Rumah Pompa",
    "volume": 1.0,
    "unit": "bh",
    "unitPrice": 1693450.0
  },
  {
    "id": "F.2.5-1",
    "segmentCode": "F.2.5",
    "code": "F.2.5.1",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pompa Electric Submersible Axial sebanyak 3 unit x Q = 0,5 m3/dt beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 12128518550.0
  },
  {
    "id": "F.2.5-2",
    "segmentCode": "F.2.5",
    "code": "F.2.5.2",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pompa Lumpur 50 lt/dt beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 0.0
  },
  {
    "id": "F.2.5-3",
    "segmentCode": "F.2.5",
    "code": "F.2.5.3",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Rotary Screen beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 8747306600.0
  },
  {
    "id": "F.2.5-4",
    "segmentCode": "F.2.5",
    "code": "F.2.5.4",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pintu Elektrik beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 3124273840.0
  },
  {
    "id": "F.2.5-5",
    "segmentCode": "F.2.5",
    "code": "F.2.5.5",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Baru PLN 240 kVA beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 1609462585.0
  },
  {
    "id": "F.2.5-6",
    "segmentCode": "F.2.5",
    "code": "F.2.5.6",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Baru Genset 300 kVA beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 1061672500.0
  },
  {
    "id": "F.3.1-1",
    "segmentCode": "F.3.1",
    "code": "F.3.1.1",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 2,64)m dimuat ke DT dengan exca. Std",
    "volume": 353.0,
    "unit": "m3",
    "unitPrice": 6582.1328571428585
  },
  {
    "id": "F.3.1-2",
    "segmentCode": "F.3.1",
    "code": "F.3.1.2",
    "ahsp": "",
    "description": "1 m3 urukan tanah biasa atau tanah liat berpasir tanpa pemadatan secara manual",
    "volume": 164.0,
    "unit": "m3",
    "unitPrice": 313995.0
  },
  {
    "id": "F.3.1-3",
    "segmentCode": "F.3.1",
    "code": "F.3.1.3",
    "ahsp": "",
    "description": "Pembuangan material yang tidak terpakai dimuat ke DT dan diangkut ke dumpsite (jarak 1km)",
    "volume": 353.0,
    "unit": "m3",
    "unitPrice": 24629.36692265332
  },
  {
    "id": "F.3.1-4",
    "segmentCode": "F.3.1",
    "code": "*C.1.2",
    "ahsp": "",
    "description": "Menggali 1m3 tanah biasa di BA/Saluran sedalam (0-40)%Dm atau (0 - 5,4)m dimuat ke DT dengan exca. L.A",
    "volume": 0.0,
    "unit": "m3",
    "unitPrice": 13499.445535714287
  },
  {
    "id": "F.3.2-1",
    "segmentCode": "F.3.2",
    "code": "F.3.2.1",
    "ahsp": "",
    "description": "Pengadaan CCSP W.450 x 1000 x 12000",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 14163617.1875
  },
  {
    "id": "F.3.2-2",
    "segmentCode": "F.3.2",
    "code": "F.3.2.2",
    "ahsp": "",
    "description": "(VDP) Per m penetrasi turap beton tulang pre-cast W-450",
    "volume": 0.0,
    "unit": "m",
    "unitPrice": 180654.06857142856
  },
  {
    "id": "F.3.2-3",
    "segmentCode": "F.3.2",
    "code": "F.3.2.3",
    "ahsp": "",
    "description": "Per-1 x potong Tiang pancang beton W-450",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 249180.668
  },
  {
    "id": "F.3.2-4",
    "segmentCode": "F.3.2",
    "code": "F.3.2.4",
    "ahsp": "",
    "description": "Pengadaan Tiang pancang D.400 L.12000",
    "volume": 25.0,
    "unit": "bh",
    "unitPrice": 4746040.234375
  },
  {
    "id": "F.3.2-5",
    "segmentCode": "F.3.2",
    "code": "F.3.2.5",
    "ahsp": "",
    "description": "Pengadaan Tiang pancang D.400 L.12000",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 4706440.234375
  },
  {
    "id": "F.3.2-6",
    "segmentCode": "F.3.2",
    "code": "F.3.2.6",
    "ahsp": "",
    "description": "(DDH) Per-m penetrasi tiang beton spun diameter 40 7,5 cm",
    "volume": 575.0,
    "unit": "m",
    "unitPrice": 149359.13142857142
  },
  {
    "id": "F.3.2-7",
    "segmentCode": "F.3.2",
    "code": "F.3.2.7",
    "ahsp": "",
    "description": "per-1 x potong tiang pancang beton diameter 40 cm atau persegi 40 cm",
    "volume": 25.0,
    "unit": "bh",
    "unitPrice": 218460.0
  },
  {
    "id": "F.3.2-8",
    "segmentCode": "F.3.2",
    "code": "F.3.2.8",
    "ahsp": "",
    "description": "Pengadaan Mini Pile 20 X 20 x 300",
    "volume": 0.0,
    "unit": "bh",
    "unitPrice": 715106.216931217
  },
  {
    "id": "F.3.2-9",
    "segmentCode": "F.3.2",
    "code": "F.3.2.9",
    "ahsp": "",
    "description": "(DDH) Per m penetrasi Tiang Beton diameter 20 cm atau Persegi 20 x 20 cm",
    "volume": 0.0,
    "unit": "m",
    "unitPrice": 106249.97428571428
  },
  {
    "id": "F.3.2-10",
    "segmentCode": "F.3.2",
    "code": "F.2.2.10",
    "ahsp": "",
    "description": "Sewa SSP tipe II",
    "volume": 0.0,
    "unit": "m",
    "unitPrice": 87500.0
  },
  {
    "id": "F.3.2-11",
    "segmentCode": "F.3.2",
    "code": "F.2.2.11",
    "ahsp": "",
    "description": "(VPD) Per-m' panjang penetrasi turap baja profil Larsen 400x100x10,5 mm, 48 kg/m' (Menggunakan Crane truck)",
    "volume": 0.0,
    "unit": "m",
    "unitPrice": 93790.11
  },
  {
    "id": "F.3.2-12",
    "segmentCode": "F.3.2",
    "code": "F.2.2.12",
    "ahsp": "",
    "description": "Cabut dan Muat Turap Baja Profil 400x100x10,5 mm - 48 kg/m' ke DT",
    "volume": 0.0,
    "unit": "btg",
    "unitPrice": 18845.33
  },
  {
    "id": "F.3.2-13",
    "segmentCode": "F.3.2",
    "code": "F.2.2.13",
    "ahsp": "",
    "description": "Sewa Baja Profil",
    "volume": 0.0,
    "unit": "kg",
    "unitPrice": 17875.44
  },
  {
    "id": "F.3.2-14",
    "segmentCode": "F.3.2",
    "code": "F.2.2.14",
    "ahsp": "",
    "description": "1 kg pabrikasi dan ereksi baja profil",
    "volume": 0.0,
    "unit": "kg",
    "unitPrice": 18235.17
  },
  {
    "id": "F.3.4-1",
    "segmentCode": "F.3.4",
    "code": "F.3.4.1",
    "ahsp": "",
    "description": "1 m3 Pengecoran Beton menggunakan Ready Mixed Fc 25",
    "volume": 230.61,
    "unit": "m3",
    "unitPrice": 1095765.0
  },
  {
    "id": "F.3.4-2",
    "segmentCode": "F.3.4",
    "code": "F.3.4.2",
    "ahsp": "",
    "description": "1 m2 Bekisting biasa untuk fondasi dan sloof beton dengan multiplek 12 mm atau 18 mm (TP)",
    "volume": 522.55,
    "unit": "m2",
    "unitPrice": 155705.0
  },
  {
    "id": "F.3.4-3",
    "segmentCode": "F.3.4",
    "code": "F.3.4.3",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, dan sloof untuk BjTP diameter kurang dari 12 mm, cara Manual",
    "volume": 974.76,
    "unit": "kg",
    "unitPrice": 13129.6
  },
  {
    "id": "F.3.4-4",
    "segmentCode": "F.3.4",
    "code": "F.3.4.4",
    "ahsp": "",
    "description": "1 kg Penulangan kolom, balok, ring balk, sloof, dan shearwall untuk BjTP diameter lebih dari sama dengan 12 mm, cara Semi mekanis",
    "volume": 11974.0,
    "unit": "kg",
    "unitPrice": 20851.6
  },
  {
    "id": "F.3.5-1",
    "segmentCode": "F.3.5",
    "code": "F.3.5.1",
    "ahsp": "",
    "description": "Pasangan 1 m U-Ditch 150x100x120 cm, 1.658 kg (dengan seal karet)",
    "volume": 4.0,
    "unit": "bh",
    "unitPrice": 4162838.901571429
  },
  {
    "id": "F.3.5-2",
    "segmentCode": "F.3.5",
    "code": "F.3.5.2",
    "ahsp": "",
    "description": "Pemasangan 1 m2 dinding bata merah tebal 1/2 batu campuran 1 SP 6 PP",
    "volume": 189.26,
    "unit": "m2",
    "unitPrice": 164807.13333333336
  },
  {
    "id": "F.3.5-3",
    "segmentCode": "F.3.5",
    "code": "F.3.5.3",
    "ahsp": "",
    "description": "Pemasangan 1 m2 plesteran 1 SP 3 PP Tebal 15 mm",
    "volume": 378.52,
    "unit": "m2",
    "unitPrice": 93469.75
  },
  {
    "id": "F.3.5-4",
    "segmentCode": "F.3.5",
    "code": "F.3.5.4",
    "ahsp": "",
    "description": "Pemasangan 1m2 acian",
    "volume": 378.52,
    "unit": "m2",
    "unitPrice": 79676.85
  },
  {
    "id": "F.3.5-5",
    "segmentCode": "F.3.5",
    "code": "F.3.5.5",
    "ahsp": "",
    "description": "Pemasangan 1 m2 Lantai Homogeneous Tile polish ukuran 60 x 60 (1SP 2PP)",
    "volume": 52.88,
    "unit": "m2",
    "unitPrice": 376926.55
  },
  {
    "id": "F.3.5-6",
    "segmentCode": "F.3.5",
    "code": "F.3.5.6",
    "ahsp": "",
    "description": "Pengecatan 1 m2 tembok baru eksterior (1 Lapis Cat dasar , 2 Lapis Cat Penutup)",
    "volume": 189.26,
    "unit": "m2",
    "unitPrice": 62211.56333333334
  },
  {
    "id": "F.3.5-7",
    "segmentCode": "F.3.5",
    "code": "F.3.5.7",
    "ahsp": "",
    "description": "Pengecatan 1 m2 tembok baru interior (1 Lapis Cat dasar , 2 Lapis Cat Penutup)",
    "volume": 189.26,
    "unit": "m2",
    "unitPrice": 57009.223333333335
  },
  {
    "id": "F.3.5-8",
    "segmentCode": "F.3.5",
    "code": "F.3.5.8",
    "ahsp": "",
    "description": "Pemasangan 1 m pipa PVC AW DN 1-1/2 (40mm)",
    "volume": 18.0,
    "unit": "m",
    "unitPrice": 55490.6
  },
  {
    "id": "F.3.5-9",
    "segmentCode": "F.3.5",
    "code": "F.3.5.9",
    "ahsp": "",
    "description": "Pemasangan 1 m pipa PVC D, DN 4",
    "volume": 28.0,
    "unit": "m",
    "unitPrice": 235614.5
  },
  {
    "id": "F.3.5-10",
    "segmentCode": "F.3.5",
    "code": "F.3.5.10",
    "ahsp": "",
    "description": "Pembuatan dan Pemasangan 1 m Railing Besi Pengaman Tinggi 1,2 m",
    "volume": 33.59,
    "unit": "m",
    "unitPrice": 732766.32
  },
  {
    "id": "F.3.5-11",
    "segmentCode": "F.3.5",
    "code": "F.3.5.11",
    "ahsp": "",
    "description": "Pemasangan 1 m3 paving block ( block beton) natural tebal 6 cm fc 25 Mpa dan pengunci topi uskup untuk jalan akses/penghubung lecara manual",
    "volume": 30.58,
    "unit": "m2",
    "unitPrice": 176863.5
  },
  {
    "id": "F.3.5-12",
    "segmentCode": "F.3.5",
    "code": "F.3.5.12",
    "ahsp": "",
    "description": "Pemasangan 1 m kanstin tebal 10x20x40 dengan kupingan untuk jalan lingkungan (jalan lokal)",
    "volume": 59.78,
    "unit": "m",
    "unitPrice": 84555.09857142858
  },
  {
    "id": "F.3.5-13",
    "segmentCode": "F.3.5",
    "code": "F.3.5.13",
    "ahsp": "",
    "description": "Pemasangan 1 m2 rolling door besi",
    "volume": 3.2,
    "unit": "m2",
    "unitPrice": 441888.81
  },
  {
    "id": "F.3.5-14",
    "segmentCode": "F.3.5",
    "code": "F.3.5.14",
    "ahsp": "",
    "description": "Pemasangan 1 m2 Pintu Alumunium Strip Lebar 8 cm",
    "volume": 3.46,
    "unit": "m2",
    "unitPrice": 1875027.0
  },
  {
    "id": "F.3.5-15",
    "segmentCode": "F.3.5",
    "code": "F.3.5.15",
    "ahsp": "",
    "description": "Pembuatan dan Pemasangan 1 m2 Pintu Besi Pelat Baja tebal 2 mm Rangkap, Rangka Baja Siku",
    "volume": 2.0,
    "unit": "bh",
    "unitPrice": 1984510.0
  },
  {
    "id": "F.3.5-16",
    "segmentCode": "F.3.5",
    "code": "F.3.5.16",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Papan Nama untuk Rumah Pompa",
    "volume": 1.0,
    "unit": "bh",
    "unitPrice": 1693450.0
  },
  {
    "id": "F.3.6-1",
    "segmentCode": "F.3.6",
    "code": "F.3.6.1",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pompa Electric Submersible Axial sebanyak 2 unit x Q = 0,5 m3/dt beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 7366695285.0
  },
  {
    "id": "F.3.6-2",
    "segmentCode": "F.3.6",
    "code": "F.3.6.2",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pompa Lumpur 50 lt/dt beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 735722975.0
  },
  {
    "id": "F.3.6-3",
    "segmentCode": "F.3.6",
    "code": "F.3.6.3",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Rotary Screen beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 4033186300.0
  },
  {
    "id": "F.3.6-4",
    "segmentCode": "F.3.6",
    "code": "F.3.6.4",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Pintu Elektrik beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 1398693080.0
  },
  {
    "id": "F.3.6-5",
    "segmentCode": "F.3.6",
    "code": "F.3.6.5",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Baru PLN 197 kVA beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 1004498947.5
  },
  {
    "id": "F.3.6-6",
    "segmentCode": "F.3.6",
    "code": "F.3.6.6",
    "ahsp": "",
    "description": "Pengadaan dan Pemasangan Baru Genset 250 kVA beserta kelengkapannya",
    "volume": 1.0,
    "unit": "Ls",
    "unitPrice": 836315000.0
  }
];

export function generateDefaultItems(): HpsItem[] {
  return DEFAULT_ITEMS.map((it) => ({ ...it }));
}

export const INITIAL_STATE: NufrepAppState = {
  projectInfo: {
    namaPaket: "Pengendali Banjir Kali Kedurus Di Kota Surabaya",
    nomorKontrak: "PB.02.01/Bbws10.7.1/433/2026/Kedurus",
    tanggalKontrak: "",
    nilaiKontrak: 314723221000,
    kontraktorPelaksana: "NINDYA - INDOTEKNIK, KSO",
    konsultanSupervisi:
      "PT. Brahma Seta Indonesia – PT. INAKKO International Konsulindo – PT. Ika Adya Perkasa (KSO)",
    ppk: "PPK Sungai dan Pantai I (Ima Solikhati, S.T., M.T.)",
    satker: "SNVT Pelaksanaan Jaringan Sumber Air Brantas (BBWS Brantas)",
    sumberDana: "APBN",
    lokasi:
      "Wiyung, Babatan (Kec. Wiyung), Lidah Kulon, Bangkingan (Kec. Lakarsantri), Kedurus (Kec. Karang Pilang), Kota Surabaya, Prov. Jawa Timur",
    tanggalSpmk: "",
    masaPelaksanaan: 0,
    tahunAnggaran: "2026-2027",
  },
  planCurve: [],
  hpsLocked: false,
  hpsItems: generateDefaultItems(),
  weeklyReports: [
    {
      week: 1,
      status: "Draft",
      volumes: {},
    },
  ],
  issues: [],
  photos: [],
  termins: [],
  users: [
    {
      id: "u1",
      name: "Pimpinan BBWS Brantas",
      username: "backup",
      role: "Pimpinan",
      email: "",
      wa: "",
    },
    {
      id: "u2",
      name: "Ardhian Elia Patria, S.T., M.T. (NINDYA - INDOTEKNIK, KSO)",
      username: "kontraktor1",
      role: "Kontraktor",
      email: "",
      wa: "",
    },
    {
      id: "u3",
      name: "Operator Komputer",
      username: "operator",
      role: "Admin Sistem",
      email: "",
      wa: "",
    },
    {
      id: "u4",
      name: "Ima Solikhati, S.T., M.T. (PPK Sungai dan Pantai I)",
      username: "ppk1",
      role: "PPK",
      email: "datanufrep@gmail.com",
      wa: "",
    },
    {
      id: "u5",
      name: "Edi Santoso, S.T. (Konsultan Supervisi KSO)",
      username: "supervisi1",
      role: "Konsultan Supervisi",
      email: "",
      wa: "",
    },
  ],
  logs: [
    {
      id: "l1",
      timestamp: "15/12/26, 09.30",
      actor: "Admin Sistem (Operator Komputer)",
      action: "memuat data kontrak & BOQ Addendum II (204 item pekerjaan) Pengendali Banjir Kali Kedurus",
    },
  ],
};
