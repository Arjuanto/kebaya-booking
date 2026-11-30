"""Uji pengelompokan per minggu (src/preprocessing.py).

Angka mingguan inilah yang dipelajari model, jadi pergeseran satu hari ke minggu yang
salah harus membuat tes gagal, termasuk bila perilaku pandas berubah di versi lain.
"""

import pandas as pd

from src.preprocessing import add_features, load_event_days, month_of_week, to_weekly, weeks_in_month


def test_minggu_dimulai_senin_dan_minggu_kosong_bernilai_nol():
    df = pd.DataFrame(
        {
            "tanggal_pemakaian": pd.to_datetime(
                [
                    "2026-11-16",  # Senin
                    "2026-11-29",  # Minggu: masih minggu yang dimulai 23 Nov
                    "2026-11-30",  # Senin: minggu baru
                    "2026-12-14",  # minggu 7 Des tidak punya pemesanan
                ]
            ),
            "asal_data": ["asli"] * 4,
        }
    )
    hasil = to_weekly(df).set_index("week_start")["n_bookings"]
    assert hasil.to_dict() == {
        pd.Timestamp("2026-11-16"): 1,
        pd.Timestamp("2026-11-23"): 1,
        pd.Timestamp("2026-11-30"): 1,
        pd.Timestamp("2026-12-07"): 0,
        pd.Timestamp("2026-12-14"): 1,
    }
    assert all(d.day_of_week == 0 for d in hasil.index)


def test_hanya_data_asli():
    df = pd.DataFrame(
        {
            "tanggal_pemakaian": pd.to_datetime(["2026-11-16", "2026-11-17", "2026-11-18"]),
            "asal_data": ["asli", "contoh", "asli"],
        }
    )
    assert to_weekly(df, only_origin="asli")["n_bookings"].tolist() == [2]


def test_minggu_dihitung_ke_bulan_hari_kamisnya():
    # 30 Nov-6 Des 2026: Kamisnya 3 Desember, jadi masuk Desember.
    assert [d.day for d in weeks_in_month("2026-11")] == [2, 9, 16, 23]
    assert [d.strftime("%m-%d") for d in weeks_in_month("2026-12")] == ["11-30", "12-07", "12-14", "12-21", "12-28"]
    assert [d.strftime("%m-%d") for d in weeks_in_month("2026-10")][0] == "09-28"
    assert month_of_week(pd.Timestamp("2026-11-30")) == "2026-12"
    # Setiap minggu terhitung tepat satu kali sepanjang tahun.
    semua = [d for b in range(1, 13) for d in weeks_in_month(f"2026-{b:02d}")]
    assert len(semua) == len(set(semua)) == 53


def test_n_acara_menghitung_hari_wisuda_per_minggu():
    acara = [
        {"tanggal": pd.Timestamp(t), "acara": "x", "sumber": "uji"}
        for t in ["2026-11-04", "2026-11-05", "2026-11-08", "2026-11-09"]
    ]
    weekly = pd.DataFrame({"week_start": pd.to_datetime(["2026-10-26", "2026-11-02", "2026-11-09"])})
    # Minggu 8 Nov (hari Minggu) masih minggu 2 Nov; Senin 9 Nov masuk minggu berikutnya.
    assert add_features(weekly, acara)["n_acara"].tolist() == [0, 3, 1]
    assert add_features(weekly, None)["n_acara"].tolist() == [0, 0, 0]


def test_kalender_owner_terbaca_dan_bersumber():
    acara = load_event_days()
    assert acara, "config/event_days.json kosong"
    assert all(e["sumber"] for e in acara), "setiap hari acara wajib punya sumber"
    assert [e["tanggal"] for e in acara] == sorted(e["tanggal"] for e in acara)
