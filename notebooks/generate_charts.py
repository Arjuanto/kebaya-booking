import json
from pathlib import Path
import matplotlib.pyplot as plt
import pandas as pd
import plotly.express as px
from plotly.subplots import make_subplots
import plotly.graph_objects as go

# 1. Konfigurasi Path (Sama persis dengan notebook)
def cari_akar_repo():
    for p in [Path.cwd(), *Path.cwd().parents]:
        if (p / "ml-service").is_dir():
            return p
    return Path.cwd()

REPO = cari_akar_repo()
DATA_DIR = REPO / "data"
EVENT_PATH = REPO / "ml-service" / "config" / "event_days.json"

# Simpan ke data/raw/charts agar aman dari publikasi git (ubah ke REPO/"docs"/"charts" jika ingin di-commit)
CHART_DIR = DATA_DIR / "raw" / "charts"
CHART_DIR.mkdir(parents=True, exist_ok=True)

KANDIDAT_DATA = [
    DATA_DIR / folder / f"dataset_booking_kebaya_final{ext}"
    for folder in ("clean", "raw")
    for ext in (".xlsx", ".csv")
]
DATA_PATH = next((p for p in KANDIDAT_DATA if p.exists()), None)
if DATA_PATH is None:
    raise FileNotFoundError("Dataset tidak ditemukan di data/clean/ atau data/raw/.")

# 2. Muat dan Filter Data Asli
if DATA_PATH.suffix == ".csv":
    df = pd.read_csv(DATA_PATH, parse_dates=["tanggal_pemakaian"])
else:
    df = pd.read_excel(DATA_PATH, sheet_name="data", parse_dates=["tanggal_pemakaian"])

asli = df[df["asal_data"] == "asli"].copy()
isi_event = json.loads(EVENT_PATH.read_text(encoding="utf-8"))
tgl_wisuda = pd.to_datetime(pd.Series([e["tanggal"] for e in isi_event["event_days"]])).dt.normalize().drop_duplicates()

HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

def senin_dari(tanggal):
    return tanggal - pd.to_timedelta(tanggal.dt.day_of_week, unit="D")

def baris_bertahan(data, jeda=2):
    batas = 2 + jeda
    tahan = []
    for _, g in data.sort_values("tanggal_pemakaian").groupby("kode_kebaya"):
        terakhir = None
        for idx, t in zip(g.index, g["tanggal_pemakaian"]):
            if terakhir is None or (t - terakhir).days > batas:
                tahan.append(idx)
                terakhir = t
    return pd.Index(tahan)

plt.style.use("seaborn-v0_8-whitegrid")

# --- GRAFIK 1: Top 10 Kebaya Terlaris ---
hitung = asli["kode_kebaya"].value_counts().rename_axis("code").reset_index(name="count")
bertahan_kode = asli.loc[baris_bertahan(asli, 2), "kode_kebaya"].value_counts()
hitung["bersih"] = hitung["code"].map(bertahan_kode).fillna(0).astype(int)
top10 = hitung.sort_values(["count", "bersih", "code"], ascending=[False, False, True]).head(10).iloc[::-1]

fig, ax = plt.subplots(figsize=(9, 5))
y = range(len(top10))
ax.barh([i + 0.18 for i in y], top10["count"], height=0.35, label="Total Tercatat", color="#2b5c8f")
ax.barh([i - 0.18 for i in y], top10["bersih"], height=0.35, label="Tanpa Tumpang Tindih", color="#7fb3d5")
ax.set_yticks(list(y))
ax.set_yticklabels(top10["code"])
ax.set_xlabel("Jumlah Pemesanan (Data Asli)")
ax.set_title("10 Kebaya Paling Sering Dipesan (Juni–November 2026)", fontweight="bold")
ax.legend(loc="lower right")
for i, (c, b) in enumerate(zip(top10["count"], top10["bersih"])):
    ax.text(c + 0.1, i + 0.18, str(c), va="center", fontsize=9)
    ax.text(b + 0.1, i - 0.18, str(b), va="center", fontsize=9)
plt.tight_layout()
plt.savefig(CHART_DIR / "1_top_kebaya.png", dpi=200)
plt.close()

# --- GRAFIK 2: Tren Bulanan (Wisuda vs Non-Wisuda) ---
bln = asli["tanggal_pemakaian"].dt.to_period("M")
di_wisuda = asli["tanggal_pemakaian"].dt.normalize().isin(set(tgl_wisuda))
df_bln = pd.DataFrame({
    "Wisuda": di_wisuda.groupby(bln).sum(),
    "Non-Wisuda": (~di_wisuda).groupby(bln).sum(),
})
df_bln.index = [f"{BULAN[p.month - 1]} {p.year}" for p in df_bln.index]

ax = df_bln.plot(kind="bar", stacked=True, figsize=(8, 4.8), color=["#d95f02", "#7570b3"], width=0.55)
ax.set_title("Pemesanan per Bulan: Hari Wisuda vs Hari Biasa (Data Asli)", fontweight="bold")
ax.set_ylabel("Jumlah Pemesanan")
ax.set_xlabel("")
plt.xticks(rotation=0)
for c in ax.containers:
    labels = [int(v) if v > 0 else "" for v in c.datavalues]
    ax.bar_label(c, labels=labels, label_type="center", color="white", fontweight="bold", fontsize=9)
plt.tight_layout()
plt.savefig(CHART_DIR / "2_tren_bulanan_wisuda.png", dpi=200)
plt.close()

# --- GRAFIK 3: Periode Wisuda Teramai ---
mg = senin_dari(asli["tanggal_pemakaian"]).value_counts()
mg = mg.reindex(pd.date_range(mg.index.min(), mg.index.max(), freq="7D"), fill_value=0)
ambang_ramai = 1.5 * mg.mean()

w = pd.DataFrame({"tanggal": tgl_wisuda.sort_values().reset_index(drop=True)})
w = w[(w["tanggal"] >= asli["tanggal_pemakaian"].min()) & (w["tanggal"] <= asli["tanggal_pemakaian"].max())]
w["senin"] = senin_dari(w["tanggal"])

periode_list = []
for _, g in w.groupby("senin"):
    hari = tuple(g["tanggal"])
    lbl = f"{hari[0].day} {BULAN[hari[0].month - 1]}" if len(hari) == 1 else f"{hari[0].day}–{hari[-1].day} {BULAN[hari[0].month - 1]}"
    cnt = int(asli["tanggal_pemakaian"].dt.normalize().isin(set(hari)).sum())
    periode_list.append({"label": f"Wisuda {lbl}", "count": cnt})

df_wisuda = pd.DataFrame(periode_list).sort_values("count", ascending=True)
fig, ax = plt.subplots(figsize=(8, 4))
bars = ax.barh(df_wisuda["label"], df_wisuda["count"], color="#1b9e77", height=0.5)
ax.axvline(ambang_ramai, color="#e7298a", linestyle="--", linewidth=1.5, label=f"Ambang Ramai ({ambang_ramai:.1f})")
ax.set_title("Jumlah Pemesanan per Periode Wisuda (Data Asli)", fontweight="bold")
ax.set_xlabel("Jumlah Pemesanan")
ax.legend()
ax.bar_label(bars, padding=4, fontsize=9)
plt.tight_layout()
plt.savefig(CHART_DIR / "3_periode_wisuda.png", dpi=200)
plt.close()

# --- GRAFIK 4: Sebaran Hari dalam Seminggu ---
per_hari = asli["tanggal_pemakaian"].dt.day_of_week.map(dict(enumerate(HARI))).value_counts().reindex(HARI, fill_value=0)
fig, ax = plt.subplots(figsize=(8, 4))
colors = ["#2b5c8f" if h in ("Rabu", "Kamis", "Sabtu", "Minggu") else "#b0c4de" for h in HARI]
bars = ax.bar(per_hari.index, per_hari.values, color=colors, width=0.55)
ax.set_title("Distribusi Pemesanan Berdasarkan Hari Pemakaian (Data Asli)", fontweight="bold")
ax.set_ylabel("Jumlah Pemesanan")
ax.bar_label(bars, padding=3, fontsize=9)
plt.tight_layout()
plt.savefig(CHART_DIR / "4_sebaran_hari.png", dpi=200)
plt.close()

print(f"Selesai! 4 grafik berhasil disimpan di: {CHART_DIR}")


fig_dash = make_subplots(
    rows=2, cols=2,
    subplot_titles=(
        "10 Kebaya Terlaris (Total Tercatat)",
        "Tren Pemesanan Bulanan (Wisuda vs Biasa)",
        "Periode Wisuda Teramai",
        "Sebaran Hari Pemakaian"
    )
)

# Panel 1: Top Kebaya
fig_dash.add_trace(go.Bar(y=top10["code"], x=top10["count"], orientation="h", name="Kebaya"), row=1, col=1)

# Panel 2: Bulanan
fig_dash.add_trace(go.Bar(x=df_bln.index, y=df_bln["Wisuda"], name="Hari Wisuda"), row=1, col=2)
fig_dash.add_trace(go.Bar(x=df_bln.index, y=df_bln["Non-Wisuda"], name="Hari Biasa"), row=1, col=2)

# Panel 3: Periode Wisuda
fig_dash.add_trace(go.Bar(y=df_wisuda["label"], x=df_wisuda["count"], orientation="h", name="Periode Wisuda"), row=2, col=1)

# Panel 4: Hari
fig_dash.add_trace(go.Bar(x=per_hari.index, y=per_hari.values, name="Hari"), row=2, col=2)

fig_dash.update_layout(height=750, barmode="stack", title_text="Dashboard Analisis Sewa Kebaya (Data Asli)")
fig_dash.write_html(CHART_DIR / "dashboard_interaktif.html")