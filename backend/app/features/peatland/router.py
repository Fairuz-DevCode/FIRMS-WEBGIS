# BAGIAN 1: Import library dan modul pendukung
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.config.database import get_db
from app.features.peatland.service import (
    get_peatland_geojson_from_db,
    analyze_peatland_hotspots_db
)

# BAGIAN 2: Inisialisasi router lahan gambut
router = APIRouter(prefix="/api/peatland", tags=["Peatland"])

# BAGIAN 3: Endpoint GeoJSON batas lahan gambut
@router.get("")
@router.get("/")
async def get_peatland_geojson(db: AsyncSession = Depends(get_db)):
    """
    Ambil dataset GeoJSON batas lahan gambut Indonesia dari PostGIS.
    """
    return await get_peatland_geojson_from_db(db)

# BAGIAN 4: Endpoint analisis perpotongan spasial hotspot pada lahan gambut
@router.post("/hotspot-intersection")
async def analyze_peatland_intersection(
    days: int = Query(30, description="Rentang hari akuisisi"),
    db: AsyncSession = Depends(get_db)
):
    """
    Analisis Point-in-Polygon hotspot di dalam kubah gambut via PostGIS (ST_Intersects).
    """
    db_analysis = await analyze_peatland_hotspots_db(db, days)
    if db_analysis:
        return {
            "status": "success",
            "analysis": db_analysis
        }

    return {
        "status": "success",
        "analysis": {
            "total_hotspots": 0,
            "hotspots_in_peatland": 0,
            "percentage_in_peatland": 0.0,
            "high_risk_hotspots": [],
            "source": "postgis_spatial_index"
        }
    }
