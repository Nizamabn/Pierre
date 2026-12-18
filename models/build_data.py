"""
build_data.py — transforme les données publiques brutes (data_raw/) en un
fichier unique docs/data.json lu par le site.

Usage : python models/build_data.py
"""
from __future__ import annotations

import json
import statistics as st
from datetime import date
from pathlib import Path

import numpy as np

from pierre_models import (cagr, volatility, sharpe, max_drawdown,
                           monte_carlo_irr, investment_cash_flows, irr)

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data_raw"

CITIES = {  # code INSEE : (nom, latitude, longitude)
    "75056": ("Paris", 48.857, 2.352), "13055": ("Marseille", 43.296, 5.370),
    "69123": ("Lyon", 45.764, 4.836), "31555": ("Toulouse", 43.605, 1.444),
    "06088": ("Nice", 43.710, 7.262), "44109": ("Nantes", 47.218, -1.554),
    "34172": ("Montpellier", 43.611, 3.877), "33063": ("Bordeaux", 44.838, -0.579),
    "59350": ("Lille", 50.629, 3.057), "35238": ("Rennes", 48.117, -1.678),
    "51454": ("Reims", 49.258, 4.032), "83137": ("Toulon", 43.124, 5.928),
    "42218": ("Saint-Étienne", 45.440, 4.387), "76351": ("Le Havre", 49.494, 0.108),
    "38185": ("Grenoble", 45.188, 5.724), "21231": ("Dijon", 47.322, 5.041),
    "49007": ("Angers", 47.478, -0.563), "30189": ("Nîmes", 43.837, 4.360),
    "63113": ("Clermont-Ferrand", 45.778, 3.087), "37261": ("Tours", 47.394, 0.685),
}


def rows(path: Path):
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            yield line.split()


def dvf_window(path: Path) -> dict[str, tuple[float, int]]:
    """Moyenne des médianes mensuelles pondérée par le nombre de ventes."""
    out = {}
    for r in rows(path):
        code, vals = r[0], list(map(float, r[1:]))
        n, med = vals[0::2], vals[1::2]
        out[code] = (sum(a * b for a, b in zip(n, med)) / sum(n), int(sum(n)))
    return out


def rents() -> dict[str, float]:
    out = {r[0]: float(r[1]) for r in rows(RAW / "rents.txt")}
    groups = {"75056": "751", "69123": "6938", "13055": "132"}
    arr = list(rows(RAW / "rents_arr.txt"))
    for city, prefix in groups.items():
        sel = [(float(r[1]), float(r[2])) for r in arr if r[0].startswith(prefix)]
        out[city] = sum(v * w for v, w in sel) / sum(w for _, w in sel)
    return out


def ipla():
    return [(r[0], float(r[1])) for r in rows(RAW / "ipla_010567059.txt")]


def other():
    d: dict[str, list] = {}
    for r in rows(RAW / "other_series.txt"):
        d.setdefault(r[0], []).append(r[1:])
    return d


def livret_a_annual(schedule, years):
    """Taux moyen annuel du Livret A, mois par mois."""
    sched = sorted((s[0], float(s[1])) for s in schedule)
    out = {}
    for y in years:
        tot = 0.0
        for m in range(1, 13):
            key = f"{y}-{m:02d}-01"
            tot += [v for d, v in sched if d <= key][-1]
        out[y] = tot / 12
    return out


def main():
    recent = dvf_window(RAW / "dvf_recent_1.txt")
    past = dvf_window(RAW / "dvf_past.txt")
    rent = rents()
    cities = []
    for code, (name, lat, lon) in CITIES.items():
        price, n = recent[code]
        p0, _ = past[code]
        r = rent[code]
        cities.append({
            "code": code, "name": name, "lat": lat, "lon": lon,
            "price": round(price), "sales": n,
            "chg": round(price / p0 - 1, 4),
            "rent": round(r, 2),
            "gross": round(r * 12 / price, 4),
        })
    cities.sort(key=lambda c: -c["gross"])

    idx = ipla()
    q4 = {int(q[:4]): v for q, v in idx if q.endswith("Q4")}
    years_px = sorted(q4)
    price_ret = {y: q4[y] / q4[y - 1] - 1 for y in years_px if y - 1 in q4}
    g = [price_ret[y] for y in range(2001, 2026)]
    mu, sigma = float(np.mean(g)), float(np.std(g, ddof=1))
    peak = max(idx, key=lambda x: x[1])

    o = other()
    cmp_years = list(range(2009, 2026))
    la = livret_a_annual(o["LIVRETA"], cmp_years)
    cac = {int(y): float(v) / 100 for y, v in o["CAC40GR"]}
    oat = {int(r[0]): float(r[1]) for r in rows(RAW / "oat10_annual.txt")}
    med_gross = st.median(c["gross"] for c in cities)
    net_y = med_gross * 0.70  # hypothèse : 30 % du loyer d'annonce CC part en charges, taxe foncière, vacance
    resid = {y: price_ret[y] + net_y for y in cmp_years}

    def stats(series, label):
        rr = [series[y] for y in cmp_years]
        rf = [la[y] / 100 for y in cmp_years]
        return {"label": label, "cagr": cagr(rr), "vol": volatility(rr),
                "sharpe": sharpe(rr, rf), "mdd": max_drawdown(rr),
                "worst": min(rr), "series": [round(x, 4) for x in rr]}

    comparison = {
        "years": cmp_years,
        "assets": [
            stats(resid, "Immobilier résidentiel (prix + loyers)"),
            stats(cac, "Actions françaises (CAC 40 GR)"),
            stats({y: la[y] / 100 for y in cmp_years}, "Livret A"),
        ],
        "corr_resid_cac": float(np.corrcoef([resid[y] for y in cmp_years], [cac[y] for y in cmp_years])[0, 1]),
        "net_yield_hyp": net_y,
    }
    comparison["assets"][2]["sharpe"] = None

    defaults = {"price": 200000, "rent": 750, "notary": 0.075, "works": 0, "down": 40000,
                "rate": 0.0321, "years": 20, "insurance": 0.0030, "charges": 900, "tax": 900,
                "vacancy": 1, "mgmt": 0.0, "rent_growth": 0.015, "resale_fees": 0.05, "horizon": 15}
    mc = monte_carlo_irr(defaults, mu, sigma, n=2000)
    base = irr(investment_cash_flows(defaults, [mu] * defaults["horizon"]))

    # Foncières cotées (SIIC) : indices sectoriels équipondérés, construits à partir des rendements totaux
    # annuels (dividendes réinvestis) de plusieurs foncières cotées par secteur ; voir data_raw/siic_returns.csv
    lines_raw = [l for l in (RAW / "siic_returns.csv").read_text().splitlines() if l and not l.startswith("#")]
    head = [int(y) for y in lines_raw[0].split(",")[1:]]
    firm = {l.split(",")[0]: dict(zip(head, map(float, l.split(",")[1:]))) for l in lines_raw[1:]}
    SECTORS = [("LOG", "logistique", ["ARG", "MONT"]), ("OFF", "bureaux", ["GFC", "COV", "ICAD"]), ("RET", "commerces", ["LI", "MERY"])]
    siic = {k: {"name": sec, "sector": sec, "n": len(m), "r": {y: float(np.mean([firm[t][y] for t in m])) for y in cmp_years}} for k, sec, m in SECTORS}
    basket = {y: float(np.mean([siic[t]["r"][y] for t in siic])) for y in cmp_years}

    def stats2(series):
        rr = [series[y] for y in cmp_years]
        rf = [la[y] / 100 for y in cmp_years]
        return {"cagr": cagr(rr), "vol": volatility(rr), "sharpe": sharpe(rr, rf), "mdd": max_drawdown(rr),
                "worst": min(rr), "best": max(rr), "series": [round(x, 4) for x in rr]}

    siic_out = {"years": cmp_years,
                "resid": stats2(resid),
                "basket": stats2(basket),
                "lines": {t: {"sector": siic[t]["sector"], "n": siic[t]["n"], **stats2(siic[t]["r"])} for t in siic},
                "corr_basket_resid": float(np.corrcoef([basket[y] for y in cmp_years], [resid[y] for y in cmp_years])[0, 1]),
                "corr_basket_cac": float(np.corrcoef([basket[y] for y in cmp_years], [cac[y] for y in cmp_years])[0, 1])}

    data = {
        "built": date.today().isoformat(),
        "cities": cities,
        "ipla": [{"q": q, "v": v} for q, v in idx],
        "ipla_peak": {"q": peak[0], "v": peak[1]},
        "ipla_last": {"q": idx[-1][0], "v": idx[-1][1]},
        "price_growth": {"mu": mu, "sigma": sigma, "n": len(g)},
        "oat": [{"y": y, "v": v} for y, v in sorted(oat.items())],
        "livret_a": [{"y": y, "v": round(v, 3)} for y, v in la.items()],
        "mortgage": [{"m": m, "v": float(v)} for m, v in o["MORTGAGE"]],
        "scpi": {"td": {int(y): float(v) for y, v in o["SCPI_TD"]},
                 "pga": {int(y): float(v) for y, v in o["SCPI_PGA"]}},
        "dpe": {k: float(v) for k, v in o["DPE"]},
        "green": {"apt": {k: float(v) for k, v in o["VV_APT"]},
                  "house": {k: float(v) for k, v in o["VV_HOUSE"]}},
        "comparison": comparison,
        "siic": siic_out,
        "sim_defaults": defaults,
        "sim_check": {"irr_base": base, "irr_p5": float(np.nanpercentile(mc, 5)),
                      "irr_p50": float(np.nanpercentile(mc, 50)), "irr_p95": float(np.nanpercentile(mc, 95))},
    }
    out = ROOT / "docs" / "data.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps({k: data[k] for k in ("ipla_peak", "ipla_last", "price_growth", "sim_check")}, indent=1))
    for c in cities:
        print(f'{c["name"]:18} {c["price"]:6} {c["chg"]:+.1%} {c["rent"]:5.2f} {c["gross"]:.2%} n={c["sales"]}')
    for a in comparison["assets"]:
        print(a["label"], {k: (round(v, 4) if isinstance(v, float) else v) for k, v in a.items() if k not in ("label", "series")})
    print("corr", comparison["corr_resid_cac"], "net_y", net_y)
    for k in ("resid", "basket"):
        print(k, {kk: round(vv, 4) for kk, vv in siic_out[k].items() if kk != "series"})
    for t, d in siic_out["lines"].items():
        print(t, d["sector"], round(d["cagr"], 4), round(d["vol"], 4), round(d["sharpe"], 2), round(d["worst"], 3))
    print("corr basket/resid", siic_out["corr_basket_resid"], "basket/cac", siic_out["corr_basket_cac"])


if __name__ == "__main__":
    main()
