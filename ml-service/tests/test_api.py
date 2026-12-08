"""Uji layanan model terhadap docs/api-contract.md v0.5 bagian 5.

Jalankan dari folder ml-service: pytest -q
Mencakup skenario Rencana Pengujian di Project Plan: input valid, input tidak
lengkap, nilai di luar tabel ukuran, dan kunci antar layanan yang salah.
"""

import json

import numpy as np
import pytest
from fastapi.testclient import TestClient

import app.main as main_mod
import pandas as pd

from app.main import app


KUNCI_UJI = "kunci-uji"


@pytest.fixture
def client(monkeypatch):
    # Kunci dipasang lewat variabel lingkungan dan dikirim otomatis di setiap permintaan.
    monkeypatch.setenv("API_KEY", KUNCI_UJI)
    with TestClient(app, headers={"X-API-Key": KUNCI_UJI}) as c:
        yield c


def assert_format_error(body: dict, code: str, status: str = "fail"):
    """Format error kontrak 1.2: hanya status, code, message, errors, data di level atas."""
    assert body["status"] == status
    assert body["code"] == code
    assert isinstance(body["message"], str) and body["message"]
    assert set(body) <= {"status", "code", "message", "errors", "data"}


# ---------- /v1/health ----------

def test_health(client):
    r = client.get("/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert set(body["models"]) == {"sizeEstimator", "demand"}


def test_model_di_repo_termuat(client):
    """Model yang di-commit benar-benar termuat.

    Tes lain berjalan dengan ALLOW_STUB=true, jadi tetap lulus walau models/model.joblib rusak atau
    gagal dimuat (misalnya setelah versi scikit-learn naik). Render memakai ALLOW_STUB=false, jadi
    model rusak berarti prediksi menjawab 503. Tes ini menangkapnya sebelum deploy.
    """
    meta = json.loads((main_mod.MODEL_PATH.parent / "metrics.json").read_text(encoding="utf-8"))["meta"]
    assert client.get("/v1/health").json()["models"]["demand"] == meta["version"]
    assert main_mod.state["meta"]["name"] == meta["name"]


def test_health_hanya_berversi(client):
    """Semua jalur berawalan /v1 (kontrak bagian 5). Alias /health lama sudah dihapus."""
    r = client.get("/health")
    assert r.status_code == 404
    assert r.json()["code"] == "NOT_FOUND"


# ---------- /v1/size-estimate ----------

def test_size_dalam_tabel(client):
    r = client.post("/v1/size-estimate", json={"ld": 92, "tb": 160, "bb": 55})
    assert r.status_code == 200
    body = r.json()
    assert body["size"] == "M"
    assert body["inRange"] is True
    assert "M" in body["message"]
    assert body["tableVersion"]


@pytest.mark.parametrize(
    "ld,ukuran",
    [
        # Batas tabel owner (owner-1): S 82-90, M 91-98, L 99-105, XL di atas 105.
        (82, "S"), (90, "S"), (91, "M"), (98, "M"), (99, "L"), (105, "L"), (106, "XL"), (150, "XL"),
        # Desimal dibulatkan setengah ke atas, jadi tidak jatuh di celah antar-ukuran.
        (81.5, "S"), (90.5, "M"), (98.5, "L"), (105.5, "XL"), (90.4, "S"), (105.4, "L"),
    ],
)
def test_size_nilai_batas(client, ld, ukuran):
    r = client.post("/v1/size-estimate", json={"ld": ld, "tb": 160, "bb": 55})
    assert r.status_code == 200
    assert r.json()["size"] == ukuran


def test_size_pesan_rekomendasi_awal(client):
    """Pesan menyebut hasil tabel sebagai rekomendasi awal dan arahkan ke admin (saran advisor)."""
    body = client.post("/v1/size-estimate", json={"ld": 95, "tb": 158, "bb": 55}).json()
    assert body["size"] == "M"
    pesan = body["message"].lower()
    assert "rekomendasi awal" in pesan
    assert "dikonfirmasi admin" in pesan
    assert "owner" not in pesan  # pesan tampil ke pelanggan
    assert "saat fitting" not in pesan  # fitting opsional, tidak boleh terbaca wajib
    assert not body["message"].endswith(".")  # website menambahkan titik sendiri


@pytest.mark.parametrize("ld", [60, 78, 81.4])
def test_size_di_luar_tabel_tetap_200(client, ld):
    """Di luar tabel bukan error: layanan menjawab 200 dengan inRange false."""
    # Di bawah 82 cm tidak ada di tabel owner.
    r = client.post("/v1/size-estimate", json={"ld": ld, "tb": 160, "bb": 55})
    assert r.status_code == 200
    body = r.json()
    assert body["inRange"] is False
    assert body["size"] is None
    assert "fitting" in body["message"].lower()


def test_size_input_tidak_valid_400(client):
    r = client.post("/v1/size-estimate", json={"ld": -5, "tb": 160, "bb": 55})
    assert r.status_code == 400
    body = r.json()
    assert_format_error(body, "VALIDATION_ERROR")
    assert body["errors"][0]["field"] == "ld"
    assert "Lingkar dada" in body["errors"][0]["message"]


def test_size_field_kurang(client):
    r = client.post("/v1/size-estimate", json={"ld": 92})
    assert r.status_code == 400
    body = r.json()
    assert_format_error(body, "VALIDATION_ERROR")
    fields = {e["field"] for e in body["errors"]}
    assert {"tb", "bb"} <= fields


def test_size_bukan_angka(client):
    r = client.post("/v1/size-estimate", json={"ld": "sembilan puluh", "tb": 160, "bb": 55})
    assert r.status_code == 400
    assert_format_error(r.json(), "VALIDATION_ERROR")


# ---------- /v1/predict/demand ----------

def test_predict_bentuk_response(client):
    r = client.post("/v1/predict/demand", json={"targetMonth": "2026-12"})
    assert r.status_code == 200
    body = r.json()
    assert body["targetMonth"] == "2026-12"
    assert {"name", "version"} <= set(body["model"])
    assert body["dataSource"] in {"asli", "contoh", "campuran"}
    assert body["predictions"], "predictions tidak boleh kosong"
    for item in body["predictions"]:
        assert set(item) == {"size", "predictedCount"}
        assert item["predictedCount"] >= 0


@pytest.mark.parametrize("bulan", ["2026-13", "2026-1", "Desember", "2026/12", ""])
def test_predict_format_bulan_salah(client, bulan):
    r = client.post("/v1/predict/demand", json={"targetMonth": bulan})
    assert r.status_code == 400
    body = r.json()
    assert_format_error(body, "VALIDATION_ERROR")
    assert body["errors"][0]["field"] == "targetMonth"


def test_predict_tanpa_target_month(client):
    r = client.post("/v1/predict/demand", json={})
    assert r.status_code == 400
    assert_format_error(r.json(), "VALIDATION_ERROR")


# ---------- keamanan dan error umum ----------

def test_api_key_salah_401(monkeypatch):
    monkeypatch.setenv("API_KEY", "kunci-benar")
    with TestClient(app) as c:
        r = c.post(
            "/v1/size-estimate",
            json={"ld": 92, "tb": 160, "bb": 55},
            headers={"X-API-Key": "kunci-salah"},
        )
        assert r.status_code == 401
        assert_format_error(r.json(), "UNAUTHORIZED")

        r_ok = c.post(
            "/v1/size-estimate",
            json={"ld": 92, "tb": 160, "bb": 55},
            headers={"X-API-Key": "kunci-benar"},
        )
        assert r_ok.status_code == 200


def test_api_key_kosong_di_server_menolak_401(monkeypatch):
    """Lupa mengisi API_KEY di Render tidak boleh membuat layanan terbuka."""
    monkeypatch.delenv("API_KEY", raising=False)
    with TestClient(app) as c:
        for headers in ({}, {"X-API-Key": ""}, {"X-API-Key": "apa-saja"}):
            r = c.post("/v1/size-estimate", json={"ld": 92, "tb": 160, "bb": 55}, headers=headers)
            assert r.status_code == 401
            assert_format_error(r.json(), "UNAUTHORIZED")
        r = c.post("/v1/predict/demand", json={"targetMonth": "2026-12"})
        assert r.status_code == 401
        # /v1/health tetap bisa dipanggil untuk membangunkan layanan.
        assert c.get("/v1/health").status_code == 200


def test_api_key_non_ascii_401_bukan_500(client):
    """compare_digest pada str menolak non-ASCII; harus tetap dijawab 401."""
    for kunci in ["é", "kunci-ujié", "ключ"]:
        r = client.post(
            "/v1/size-estimate",
            json={"ld": 92, "tb": 160, "bb": 55},
            headers={"X-API-Key": kunci.encode("utf-8")},
        )
        assert r.status_code == 401, kunci
        assert_format_error(r.json(), "UNAUTHORIZED")


def test_api_key_tidak_dikirim_401(client):
    r = client.post(
        "/v1/size-estimate", json={"ld": 92, "tb": 160, "bb": 55}, headers={"X-API-Key": ""}
    )
    assert r.status_code == 401


def test_health_tanpa_kunci_tetap_bisa(monkeypatch):
    """Backend memakai /health untuk membangunkan layanan, jadi tidak perlu kunci."""
    monkeypatch.setenv("API_KEY", "kunci-benar")
    with TestClient(app) as c:
        assert c.get("/v1/health").status_code == 200


def test_endpoint_tidak_ada_404(client):
    r = client.get("/v1/tidak-ada")
    assert r.status_code == 404
    assert_format_error(r.json(), "NOT_FOUND")


# ---------- jalur model sungguhan (pipeline tiruan) ----------

class PipelineTiruan:
    """Memprediksi 1 pemesanan per minggu ditambah 1 per hari wisuda, supaya hasil bulanan
    mudah dihitung dan terlihat wisuda mana yang ikut masuk bulan itu."""

    def predict(self, X):
        return np.ones(len(X)) + X["n_acara"].to_numpy()


def acara(tanggal, nama):
    return {"tanggal": pd.Timestamp(tanggal), "acara": nama, "sumber": "uji"}


@pytest.fixture
def client_model(client):
    main_mod.state["pipeline"] = PipelineTiruan()
    main_mod.state["meta"] = {
        "name": "ridge",
        "version": "1.0.0",
        "mae_validasi": 4.3,
        "data_source": "asli",
        "size_proportions": {"M": 0.5, "S": 0.25, "L": 0.25},
        "bulan_data_asli": ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"],
    }
    lama = main_mod.state["event_days"]
    main_mod.state["event_days"] = [
        acara("2026-11-04", "Wisuda IAIN"),
        acara("2026-12-02", "Wisuda Poltekkes"),  # minggu 30 Nov-6 Des, Kamisnya 3 Des
        acara("2026-12-29", "Wisuda Unmuh"),
    ]
    yield client
    main_mod.state["pipeline"] = None
    main_mod.state["meta"] = None
    main_mod.state["event_days"] = lama


def prediksi(c, bulan):
    return c.post("/v1/predict/demand", json={"targetMonth": bulan}).json()


def test_predict_jumlah_mingguan_per_bulan(client_model):
    # Minggu November 2026 menurut hari Kamis: 2, 9, 16, 23 Nov (minggu 30 Nov masuk Desember).
    # 4 minggu x 1 + 1 wisuda (4 Nov) = 5.
    body = prediksi(client_model, "2026-11")
    assert body["totalPredicted"] == 5.0
    assert body["sizeBreakdown"] == "proporsi_historis"
    assert body["model"]["maeValidasi"] == 4.3
    assert body["dataSource"] == "asli"
    per_ukuran = {p["size"]: p["predictedCount"] for p in body["predictions"]}
    assert per_ukuran == {"S": 1.2, "M": 2.5, "L": 1.2}
    # Urutan mengikuti tabel ukuran (kecil ke besar), bukan urutan proporsi.
    assert [p["size"] for p in body["predictions"]] == ["S", "M", "L"]


def test_wisuda_awal_bulan_terhitung_di_bulan_itu(client_model):
    # Desember 2026: minggu 30 Nov, 7, 14, 21, 28 Des = 5 minggu, ditambah wisuda 2 dan 29 Des.
    assert prediksi(client_model, "2026-12")["totalPredicted"] == 7.0


def test_predict_note_null_untuk_bulan_yang_ada_di_data_asli(client_model):
    assert prediksi(client_model, "2026-10")["note"] is None


def test_note_menyebut_wisuda_yang_diketahui(client_model):
    note = prediksi(client_model, "2026-12")["note"]
    assert "di luar periode data asli" in note
    assert "Wisuda Poltekkes (2 Desember)" in note and "Wisuda Unmuh (29 Desember)" in note
    assert "gambaran kasar" in note


def test_note_bulan_tanpa_jadwal_wisuda(client_model):
    note = prediksi(client_model, "2027-03")["note"]
    assert "belum ada jadwal wisuda" in note
    assert "gambaran kasar" in note


# ---------- berkas model rusak ----------

def test_model_rusak_tidak_mematikan_layanan(monkeypatch, tmp_path):
    """Berkas model rusak (atau dari versi scikit-learn lain) hanya mematikan prediksi."""
    rusak = tmp_path / "model.joblib"
    rusak.write_bytes(b"bukan berkas joblib")
    monkeypatch.setattr(main_mod, "MODEL_PATH", rusak)
    monkeypatch.setenv("API_KEY", KUNCI_UJI)
    with TestClient(app, headers={"X-API-Key": KUNCI_UJI}) as c:
        assert c.get("/v1/health").json()["models"]["demand"] == "gagal-dimuat"
        r = c.post("/v1/size-estimate", json={"ld": 92, "tb": 160, "bb": 55})
        assert r.status_code == 200 and r.json()["size"] == "M"

        monkeypatch.setattr(main_mod, "ALLOW_STUB", False)
        r = c.post("/v1/predict/demand", json={"targetMonth": "2026-12"})
        assert r.status_code == 503
        assert_format_error(r.json(), "MODEL_UNAVAILABLE", status="error")

        monkeypatch.setattr(main_mod, "ALLOW_STUB", True)
        body = c.post("/v1/predict/demand", json={"targetMonth": "2026-12"}).json()
        assert body["sizeBreakdown"] == "tiruan"


def test_model_dengan_fitur_lama_dianggap_gagal_dimuat(monkeypatch, tmp_path):
    """Model lama (fitur bulan) tidak boleh terlihat sehat lalu gagal 500 saat prediksi."""
    import joblib
    from sklearn.dummy import DummyRegressor

    lama = tmp_path / "model.joblib"
    model = DummyRegressor().fit(pd.DataFrame({"bulan": [6, 7]}), [1, 2])
    joblib.dump({"pipeline": model, "meta": {"version": "1.0.0", "fitur": ["bulan", "is_event_week"]}}, lama)
    monkeypatch.setattr(main_mod, "MODEL_PATH", lama)
    monkeypatch.setattr(main_mod, "ALLOW_STUB", False)
    monkeypatch.setenv("API_KEY", KUNCI_UJI)
    with TestClient(app, headers={"X-API-Key": KUNCI_UJI}) as c:
        assert c.get("/v1/health").json()["models"]["demand"] == "gagal-dimuat"
        r = c.post("/v1/predict/demand", json={"targetMonth": "2026-12"})
        assert r.status_code == 503
        assert_format_error(r.json(), "MODEL_UNAVAILABLE", status="error")
