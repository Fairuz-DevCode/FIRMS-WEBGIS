# 🔬 Metodologi Analisis Spasial & Arsitektur PostGIS

Dokumen ini menjelaskan metodologi ilmiah dan optimasi geospasial yang digunakan pada sistem **PRIMS**.

---

## 1. Multi-Criteria Evaluation (MCE) Skor Risiko Karhutla

Tingkat keparahan titik api dikuantifikasi dalam rentang skor **0 hingga 100 poin**:

$$\text{Skor Risiko} = S_{\text{Gambut}} (35\%) + S_{\text{Kekeringan Tanah}} (25\%) + S_{\text{Defisit Hujan}} (20\%) + S_{\text{Intensitas Api}} (20\%)$$

| Parameter | Kondisi | Poin Bobot | Dasar Ilmiah |
| :--- | :--- | :---: | :--- |
| **Karakteristik Gambut** | Di Dalam Lahan Gambut | **35 pts** | Gambut terbakar di bawah permukaan (*subsurface smoldering*), menghasilkan kabut asap tinggi dan sangat sulit padam. |
| | Tanah Mineral | **10 pts** | Api berada di permukaan, relatif lebih mudah dikendalikan. |
| **Kelembaban Tanah (m³/m³)** | $< 0.20$ (Sangat Kritis) | **25 pts** | Tanah kering kerontang, serasah mudah tersulut. |
| | $0.20 - 0.35$ (Cukup Kering) | **15 pts** | Zona rawan transisi. |
| | $> 0.35$ (Lembab/Jenuh) | **5 pts** | Kelembaban tanah tinggi meredam laju api. |
| **Curah Hujan (mm)** | $< 1.0\text{ mm}$ (Nir Hujan) | **20 pts** | Defisit air ekstrem. |
| | $1.0 - 5.0\text{ mm}$ (Sangat Ringan) | **12 pts** | Minim hujan. |
| | $> 5.0\text{ mm}$ (Hujan Sedang) | **3 pts** | Air hujan membasahi tajuk pohon. |
| **Intensitas Api & Confidence** | FRP $\ge 10\text{ MW}$ / High Conf | **20 pts** | Satelit mendeteksi radiasi termal berenergi masif. |
| | FRP $5 - 10\text{ MW}$ | **12 pts** | Energi panas moderat. |
| | FRP $< 5\text{ MW}$ / Low Conf | **5 pts** | Titik panas skala kecil. |

**Klasifikasi Akhir:**
- $\ge 75$ Poin: **Sangat Kritis** (Merah Pekat)
- $50 - 74$ Poin: **Tinggi** (Oranye Tua)
- $30 - 49$ Poin: **Sedang** (Kuning Amber)
- $< 30$ Poin: **Rendah** (Hijau)

---

## 2. Analisis Probabilitas Pemicu Kebakaran (Ulah Manusia vs Alami)

```text
Probabilitas Manusia (%) = Baseline (85%) ± Koreksi Tutupan Lahan ± Koreksi Kluster Spasial ± Koreksi Suhu Udara
Probabilitas Alami (%)   = 100% - Probabilitas Manusia (%)
```

- **Tutupan Lahan (Sentinel-2 10m LULC)**: Semak belukar / lahan terbuka / tanaman pangan menambah indikasi manusia (**+8%**).
- **Kepadatan Kluster Spasial (15 km)**: $\ge 10$ titik api berdekatan $\rightarrow$ indikasi pembakaran terorganisir (**+5%**); titik terisolasi $\rightarrow$ pembakaran skala kecil (**-15%**).
- **Suhu Udara Permukaan (ERA5 2m)**: Suhu normal tropis (24°C–32°C) menguatkan faktor manusia; suhu ekstrem (> 34°C) sedikit meningkatkan faktor alami (**-10% faktor manusia**).

---

## 3. Optimasi PostGIS (Boundary Clipping & Spatial KNN)

- **Boundary Clipping**: Memotong layer cuaca ERA5 agar hanya mencakup wilayah darat Indonesia (`is_indonesia = TRUE`) menggunakan `ST_Intersects(r.geom, b.geom)` terhadap `indonesia_boundary`.
- **Spatial KNN (`<->`)**: Pencarian titik cuaca terdekat menggunakan *R-Tree GIST Index* dalam eksekusi sub-milidetik:
  ```sql
  SELECT suhu_celsius
  FROM temperature
  WHERE waktu = (SELECT MAX(waktu) FROM temperature)
  ORDER BY geom <-> ST_SetSRID(ST_MakePoint(lng, lat), 4326)
  LIMIT 1;
  ```
- **Event-Driven Caching**: In-memory LRU cache pada FastAPI otomatis di-invalidate hanya ketika modul sinkronisasi (`sync.py`) selesai memasukkan data satelit terbaru.
