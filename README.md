<div align="center">

# PRIMS — WebGIS Pemantauan Titik Api & Analisis Spasial Gambut Indonesia

**Platform WebGIS interaktif untuk pemantauan titik api aktif (NASA FIRMS), analisis risiko karhutla multi-kriteria (MCE), dan forensik pemicu kebakaran berbasis ekosistem gambut & iklim ERA5.**

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![PostGIS](https://img.shields.io/badge/PostGIS-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

---

## Overview

**PRIMS** adalah sistem WebGIS pemantauan kebakaran hutan dan lahan (karhutla) di Indonesia yang menghubungkan data titik api aktif **NASA FIRMS (VIIRS S-NPP 375m)** dengan parameter biofisik lingkungan: **iklim ECMWF ERA5** (suhu udara, curah hujan, kelembaban tanah), **tutupan lahan Sentinel-2 (10m LULC)**, serta **peta kubah gambut KLHK** dan batas administratif 34 provinsi Indonesia.

---

## Application Preview

### Homepage — Peta Interaktif & Kluster Titik Api
Tampilan peta interaktif seluruh Indonesia dengan layer kubah gambut KLHK, kluster titik api NASA FIRMS, serta kontrol navigasi pada navbar (Basemap, Sensor, Layer, Wilayah, dan Kalender).

![Tampilan Homepage WebGIS PRIMS](./docs/images/homepage.png)

### Pusat Analisis Spasial Titik Api (Sidebar Analitik)
Saat titik api diklik, sidebar kanan otomatis terbuka menyajikan **Diagnosis & Sintesis Lapangan**, **Analisis Faktor Iklim & Kondisi Fisik** (Curah Hujan, Kelembaban Tanah, Suhu Udara, Radiasi Api/FRP), serta **Tipologi Kebakaran** tanpa menutupi peta.

![Tampilan Analisis Spasial Titik Api](./docs/images/analisis.png)

---

## System Architecture

```mermaid
flowchart LR
    subgraph Sources["Data Sources"]
        NF["NASA FIRMS (VIIRS S-NPP 375m)"]
        E5["ECMWF ERA5 (Suhu, Hujan, Soil Moisture)"]
        ES["Esri Sentinel-2 (10m LULC)"]
        KL["KemenLHK (Kubah Gambut)"]
        IB["BPS / BIG (Batas 34 Provinsi)"]
    end

    subgraph DB["PostGIS Engine (EPSG:4326)"]
        H_TBL["hotspots (GIST)"]
        P_TBL["peatlands (GIST)"]
        C_TBL["climate_layers (GIST)"]
        B_TBL["indonesia_boundary (GIST)"]
    end

    subgraph API["Backend FastAPI"]
        SYNC["APScheduler Sync (04:00 & 16:00 WIB)"]
        REST["REST API (/api/hotspots, /api/analytics)"]
        CACHE["In-Memory LRU & Event-Driven Cache"]
    end

    subgraph Web["Frontend React + Leaflet"]
        UI["Navbar Controls + Leaflet Map + Analytics Sidebar"]
    end

    NF --> SYNC --> H_TBL
    KL --> P_TBL
    E5 --> C_TBL
    IB --> B_TBL
    H_TBL & P_TBL & C_TBL & B_TBL --> REST --> CACHE --> UI
```

---

## Key Features

### WebGIS Frontend (`frontend/`)
- **Interactive Map & Clustering**: Visualisasi jutaan titik api menggunakan Leaflet dengan mode *Marker Cluster* dan *Heatmap*, dilengkapi pergantian basemap (Citra Satelit Esri & Peta Polos).
- **Navbar Dropdown Controls**: Filter cepat berdasarkan **Sensor Satelit**, **Layer Spasial** (Titik Api, Gambut, Sentinel-2 LULC, Curah Hujan, Kelembaban Tanah, Suhu Udara), **Wilayah** (Pulau & Provinsi dengan auto-zoom), serta **Kalender Tanggal**.
- **Spatial Analysis Sidebar**: Drawer kanan non-intrusif yang menampilkan *Donut Chart* probabilitas pemicu kebakaran (*Ulah Manusia vs Alami*), skor risiko MCE (`0–100`), kepadatan kluster radius 15 km, serta parameter iklim ERA5.

### Spatial Backend & Analytics (`backend/`)
- **Multi-Criteria Evaluation (MCE)**: Kuantifikasi skor risiko karhutla (`0–100`) berdasarkan bobot Gambut (`35%`), Kelembaban Tanah (`25%`), Defisit Hujan (`20%`), dan Intensitas Api / FRP (`20%`).
- **Fire Forensics (Human vs Natural)**: Model inferensi spasial dinamis dengan baseline `85%` faktor manusia yang dikoreksi oleh tutupan lahan Sentinel-2, kepadatan kluster 15 km, dan anomali suhu udara ERA5.
- **Boundary Clipping & Pre-Enrichment**: Layer cuaca ERA5 dipotong mengikuti kontur darat 34 provinsi Indonesia (`is_indonesia = TRUE`), dan atribut `province` serta `is_peatland` langsung diisi saat sinkronisasi.
- **Event-Driven Caching**: In-memory LRU cache yang otomatis di-invalidate hanya ketika modul `sync.py` selesai memasukkan data satelit terbaru.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11+, FastAPI, SQLAlchemy / GeoAlchemy2, APScheduler, Uvicorn |
| **Database** | PostgreSQL + PostGIS (GIST Spatial Index, Spatial KNN `<->`) |
| **Frontend** | React, TypeScript/JavaScript, Vite, Tailwind CSS, Leaflet |
| **Data Sources** | NASA FIRMS (VIIRS S-NPP 375m), ECMWF ERA5, Esri Sentinel-2 LULC, KLHK |
| **DevOps & Infra** | Docker, Docker Compose, Nginx |

---

## Project Structure

```text
.
├── backend/                # FastAPI REST API, spatial queries, & APScheduler sync
├── frontend/               # React + Vite + Tailwind + Leaflet WebGIS
├── docs/
│   ├── images/             # Application screenshots (homepage & analisis)
│   └── METHODOLOGY.md      # MCE scoring, fire forensics, & PostGIS optimization
├── seed/                   # Database seeders & spatial boundary/peatland loaders
├── data/                   # Raw & cleaned hotspot, ERA5, and peatland datasets
├── docker-compose.yml      # Local full-stack orchestration (PostGIS, Backend, Frontend)
└── .env.example            # Environment variables template
```

---

## Quick Start

### 1. Clone Repository
```bash
git clone <repository-url>
cd spasial
```

### 2. Configure Environment Variables
Salin `.env.example` menjadi `.env` dan sesuaikan konfigurasi database serta API key NASA FIRMS:
```bash
cp .env.example .env
```

### 3. Run Full-Stack Infrastructure with Docker Compose
```bash
docker compose up -d
```

### 4. Access Services
| Layanan | URL | Keterangan |
| :--- | :--- | :--- |
| 🌐 **Aplikasi WebGIS** | `http://localhost:3000` | Peta interaktif & Sidebar Analisis Spasial |
| 📑 **API Documentation** | `http://localhost:5000/docs` | Dokumentasi Swagger API FastAPI |
| 🗄️ **Database PostGIS** | `localhost:5433` | Port PostgreSQL (user: `firms_user`, db: `firms_db`) |

---

## API & Spatial Standards

- **RESTful JSON & OpenAPI 3.0**: Seluruh endpoint backend terdokumentasi otomatis melalui Swagger UI (`/docs`) dan ReDoc (`/redoc`) dengan validasi skema **Pydantic**.
- **GeoJSON (RFC 7946)**: Pertukaran data geometri poligon (batas provinsi, kubah gambut) dan titik api menggunakan format standar GeoJSON.
- **Coordinate Reference System (CRS)**: Menggunakan standar global **WGS 84 (`EPSG:4326`)** untuk seluruh penyimpanan geometri PostGIS dan rendering peta Leaflet.
- **Spatial Indexing & KNN**: Query kedekatan cuaca menggunakan indeks **GIST** dan operator **Spatial K-Nearest Neighbors (`<->`)** untuk eksekusi sub-milidetik.

---

## Engineering & Methodology Documentation

Dokumentasi teknis dan metodologi lengkap tersedia di folder [`docs/`](./docs/):

- **[METHODOLOGY.md](./docs/METHODOLOGY.md)**: Rincian tabel bobot **Multi-Criteria Evaluation (MCE)**, formula forensik **Ulah Manusia vs Alami**, serta optimasi **PostGIS** (*Boundary Clipping*, *GIST*, dan *Spatial KNN*).
