"""Layanan model (FastAPI) untuk Capstone A26-CS010.

Mengikuti docs/api-contract.md v0.5 bagian 5. Dipanggil HANYA oleh backend Express,
dilindungi header X-API-Key.

    GET  /v1/health             cek layanan hidup (tanpa kunci)
    POST /v1/size-estimate      perkiraan ukuran dari tabel ukuran (aturan, bukan model)
    POST /v1/predict/demand     prediksi jumlah pemesanan untuk satu bulan

Di luar tanggung jawab layanan ini: pemeriksaan ketersediaan kebaya, pencatatan DP,
dan pemanggilan API AI generatif. Semuanya ada di backend.

Menjalankan secara lokal (dari folder ml-service):
    uvicorn app.main:app --reload
Dokumentasi otomatis: http://127.0.0.1:8000/docs
"""

from __future__ import annotations

import logging
import os
import warnings
from contextlib import asynccontextmanager
from dataclasses import asdict
from pathlib import Path

import joblib
from fastapi import Depends, FastAPI

from app.errors import ApiError, register_error_handlers
from app.schemas import (
    HealthResponse,
    ModelInfo,
    ModelVersions,
    PredictionItem,
    PredictRequest,
    PredictResponse,
    SizeRequest,
    SizeResponse,
)
from app.security import verify_api_key
from src.preprocessing import (
    FEATURE_COLUMNS,
    features_for_weeks,
    load_event_days,
    month_of_week,
    week_start,
    weeks_in_month,
)
from src.size_rule import SizeTable

try:  # .env hanya untuk pengembangan lokal; di Render variabel diisi lewat dashboard.
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
except ImportError:  # pragma: no cover
    pass

ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = Path(os.getenv("MODEL_PATH", ROOT / "models" / "model.joblib"))
if not MODEL_PATH.is_absolute():
    MODEL_PATH = ROOT / MODEL_PATH
ALLOW_STUB = os.getenv("ALLOW_STUB", "true").lower() == "true"

STUB_NOTE = (
    "JAWABAN TIRUAN. Model belum dipasang; angka ini hanya untuk menyambung integrasi "
    "dan tidak boleh ditampilkan saat demonstrasi."
)
# Angka tiruan per ukuran, hanya dipakai selama model belum ada.
STUB_COUNTS = {"S": 3.0, "M": 8.0, "L": 6.0, "XL": 2.0}

BULAN = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
]


def _tanggal(t) -> str:
    return f"{t.day} {BULAN[t.month - 1]}"


def susun_note(target_month: str, bulan_data_asli: list[str] | None, acara_bulan: list[dict]) -> str | None:
    """Catatan untuk admin (kontrak 5). null untuk bulan yang ada di data asli.

    Untuk bulan di luar data asli, model hanya tahu dua hal: permintaan minggu biasa dan
    wisuda yang tercatat di config/event_days.json. Catatan menyebut wisuda mana yang
    ikut dihitung, supaya admin tahu wisuda lain di bulan itu belum terhitung.
    Frasa "gambaran kasar" sengaja dipertahankan: pemeriksaan ringkasan AI (#33) memakainya.
    """
    if bulan_data_asli is None or target_month in bulan_data_asli:
        return None
    if acara_bulan:
        daftar = ", ".join(f"{e['acara']} ({_tanggal(e['tanggal'])})" for e in acara_bulan)
        return (
            "Bulan ini di luar periode data asli UMKM. Angkanya dihitung dari pola minggu biasa "
            f"ditambah wisuda yang sudah diketahui dari owner: {daftar}. Wisuda lain yang belum "
            "tercatat tidak ikut terhitung. Anggap sebagai gambaran kasar."
        )
    return (
        "Bulan ini di luar periode data asli UMKM dan belum ada jadwal wisuda yang diketahui, "
        "jadi angkanya hanya perkiraan minggu biasa tanpa lonjakan wisuda. Anggap sebagai "
        "gambaran kasar."
    )

log = logging.getLogger("ml-service")

state: dict = {
    "pipeline": None,
    "meta": None,
    "model_gagal": False,
    "size_table": None,
    "event_days": [],
}


def load_model(path: Path) -> None:
    """Muat model prediksi. Kalau gagal, layanan tetap menyala tanpa model.

    Perkiraan ukuran tidak membutuhkan model, jadi berkas model yang rusak atau dibuat
    dengan versi scikit-learn lain tidak boleh ikut mematikan /v1/size-estimate.

    Model yang dilatih dengan fitur berbeda dari FEATURE_COLUMNS (misalnya model lama dengan
    fitur bulan) juga dianggap gagal dimuat. Kalau tidak, /v1/health terlihat sehat padahal
    setiap prediksi gagal 500 karena kolomnya tidak cocok.
    """
    state["pipeline"], state["meta"], state["model_gagal"] = None, None, False
    if not path.exists():
        log.warning("Berkas model %s tidak ada; prediksi memakai %s.", path, "jawaban tiruan" if ALLOW_STUB else "503")
        return
    try:
        with warnings.catch_warnings(record=True) as peringatan:
            warnings.simplefilter("always")
            bundle = joblib.load(path)
            pipeline, meta = bundle["pipeline"], bundle["meta"]
        for w in peringatan:
            # Misalnya InconsistentVersionWarning: model dilatih dengan scikit-learn versi lain.
            log.warning("Peringatan saat memuat model: %s", w.message)
    except Exception:
        log.exception("Model gagal dimuat dari %s; layanan berjalan tanpa model prediksi.", path)
        state["model_gagal"] = True
        return
    fitur_model = (meta or {}).get("fitur")
    if fitur_model != FEATURE_COLUMNS:
        log.error(
            "Model di %s dilatih dengan fitur %s, sedangkan layanan memakai %s. "
            "Latih ulang dengan src/train.py; layanan berjalan tanpa model prediksi.",
            path, fitur_model, FEATURE_COLUMNS,
        )
        state["model_gagal"] = True
        return
    state["pipeline"], state["meta"] = pipeline, meta


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Model dimuat sekali saat layanan menyala, bukan setiap permintaan.
    load_model(MODEL_PATH)
    state["size_table"] = SizeTable()
    state["event_days"] = load_event_days()
    if not os.getenv("API_KEY"):
        log.error("API_KEY belum diisi; semua endpoint selain /v1/health akan menjawab 401.")
    yield
    state.clear()


app = FastAPI(
    title="Layanan Model - Sewa Kebaya By Ariegunarti",
    description=(
        "Prediksi permintaan dan perkiraan ukuran. Capstone Asah 2026, tim A26-CS010. "
        "Kontrak: docs/api-contract.md bagian 5."
    ),
    version="1.0.0",
    lifespan=lifespan,
)
register_error_handlers(app)


@app.get("/v1/health", response_model=HealthResponse, tags=["umum"])
# Alias tanpa versi, disembunyikan dari dokumentasi. Hanya supaya pengaturan health check
# Render yang lama (/health) tidak gagal; pemanggil baru memakai /v1/health.
@app.get("/health", response_model=HealthResponse, include_in_schema=False)
async def health() -> HealthResponse:
    """Cek layanan hidup. Backend memanggilnya saat menyala dan tiap 10 menit (kontrak v0.5 bagian 5)."""
    meta = state.get("meta") or {}
    table: SizeTable | None = state.get("size_table")
    if state.get("pipeline") is not None:
        demand = meta.get("version", "1.0.0")
    elif state.get("model_gagal"):
        demand = "gagal-dimuat"
    else:
        demand = "stub" if ALLOW_STUB else "belum-ada-model"
    return HealthResponse(
        status="ok",
        models=ModelVersions(
            size_estimator=table.version if table else "belum-dimuat",
            demand=demand,
        ),
    )


@app.post(
    "/v1/size-estimate",
    response_model=SizeResponse,
    tags=["aturan"],
    dependencies=[Depends(verify_api_key)],
)
async def size_estimate(req: SizeRequest) -> SizeResponse:
    """Perkiraan ukuran dari tabel ukuran. Aturan tabel, bukan model terlatih.

    Di luar tabel bukan error: tetap 200 dengan inRange false.
    """
    table: SizeTable = state["size_table"]
    hasil = table.estimate(req.ld, req.tb, req.bb)
    return SizeResponse(**asdict(hasil))


@app.post(
    "/v1/predict/demand",
    response_model=PredictResponse,
    tags=["model"],
    dependencies=[Depends(verify_api_key)],
)
async def predict_demand(req: PredictRequest) -> PredictResponse:
    """Prediksi jumlah pemesanan untuk satu bulan.

    Model dilatih per minggu; angka bulanan adalah jumlah prediksi mingguan untuk minggu
    yang hari Kamisnya jatuh di bulan itu. Model final hanya mengirim total (sizeBreakdown "tidak_tersedia"). Pecahan per ukuran
    hanya muncul bila model dilatih dengan --kolom-ukuran, dan itu BUKAN keluaran model.
    """
    pipeline = state.get("pipeline")

    if pipeline is None:
        if not ALLOW_STUB:
            raise ApiError(503, "MODEL_UNAVAILABLE", "Model belum termuat atau layanan belum siap")
        return PredictResponse(
            target_month=req.target_month,
            model=ModelInfo(name="stub", version="0.0.0", mae_validasi=None),
            data_source="contoh",
            predictions=[PredictionItem(size=s, predicted_count=c) for s, c in STUB_COUNTS.items()],
            total_predicted=sum(STUB_COUNTS.values()),
            size_breakdown="tiruan",
            note=STUB_NOTE,
        )

    meta = state.get("meta") or {}
    weeks = weeks_in_month(req.target_month)
    event_days = state.get("event_days") or []
    X = features_for_weeks(weeks, event_days)
    # Jumlah pemesanan tidak mungkin negatif.
    total = float(sum(max(0.0, float(p)) for p in pipeline.predict(X)))

    proporsi: dict[str, float] = meta.get("size_proportions") or {}
    table: SizeTable = state["size_table"]
    urutan = [s for s in table.sizes if s in proporsi] + [s for s in proporsi if s not in table.sizes]

    if proporsi:
        # Pembulatan untuk tampilan dilakukan backend; di sini cukup 1 desimal.
        predictions = [
            PredictionItem(size=s, predicted_count=round(total * proporsi[s], 1)) for s in urutan
        ]
        breakdown = "proporsi_historis"
    else:
        predictions = [PredictionItem(size="TOTAL", predicted_count=round(total, 1))]
        breakdown = "tidak_tersedia"

    # Kontrak v0.5: note hanya diisi bila ada hal yang perlu diketahui admin, selain itu null.
    acara_bulan = [e for e in event_days if month_of_week(week_start(e["tanggal"])) == req.target_month]
    note = susun_note(req.target_month, meta.get("bulan_data_asli"), acara_bulan)

    return PredictResponse(
        target_month=req.target_month,
        model=ModelInfo(
            name=meta.get("name", "tidak-diketahui"),
            version=meta.get("version", "1.0.0"),
            mae_validasi=meta.get("mae_validasi"),
        ),
        data_source=meta.get("data_source", "campuran"),
        predictions=predictions,
        total_predicted=round(total, 1),
        size_breakdown=breakdown,
        note=note,
    )
