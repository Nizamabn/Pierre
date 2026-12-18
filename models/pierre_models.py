"""
pierre_models.py — modèles de calcul du projet « Pierre ».

Toutes les fonctions sont pures et documentées ; le site web en utilise
une traduction JavaScript ligne à ligne (docs/app.js), ce fichier fait foi.
"""
from __future__ import annotations

import math
import numpy as np


# ---------------------------------------------------------------------------
# Rendement locatif
# ---------------------------------------------------------------------------
def gross_yield(annual_rent: float, price: float) -> float:
    """Rendement brut = loyer annuel / prix d'achat (hors frais)."""
    return annual_rent / price


def net_yield(annual_rent: float, price: float, notary_rate: float,
              works: float, charges: float, property_tax: float,
              vacancy_months: float, management_rate: float = 0.0) -> float:
    """Rendement net de charges (avant impôt et avant crédit).

    loyer encaissé = loyer x (12 - vacance)/12 x (1 - frais de gestion)
    coût total     = prix x (1 + frais de notaire) + travaux
    """
    rent_in = annual_rent * (12 - vacancy_months) / 12 * (1 - management_rate)
    cost = price * (1 + notary_rate) + works
    return (rent_in - charges - property_tax) / cost


# ---------------------------------------------------------------------------
# Crédit
# ---------------------------------------------------------------------------
def monthly_payment(principal: float, annual_rate: float, years: int) -> float:
    """Mensualité d'un prêt amortissable à taux fixe (hors assurance)."""
    n = years * 12
    r = annual_rate / 12
    if r == 0:
        return principal / n
    return principal * r / (1 - (1 + r) ** -n)


def remaining_balance(principal: float, annual_rate: float, years: int, months_paid: int) -> float:
    """Capital restant dû après `months_paid` mensualités."""
    r = annual_rate / 12
    pmt = monthly_payment(principal, annual_rate, years)
    if r == 0:
        return max(principal - pmt * months_paid, 0.0)
    return max(principal * (1 + r) ** months_paid - pmt * ((1 + r) ** months_paid - 1) / r, 0.0)


# ---------------------------------------------------------------------------
# TRI (taux de rendement interne)
# ---------------------------------------------------------------------------
def irr(cash_flows: list[float], lo: float = -0.99, hi: float = 1.0, tol: float = 1e-7) -> float:
    """TRI annuel par dichotomie (flux annuels, le premier est l'apport, négatif)."""
    def npv(rate: float) -> float:
        return sum(cf / (1 + rate) ** t for t, cf in enumerate(cash_flows))
    f_lo, f_hi = npv(lo), npv(hi)
    if f_lo * f_hi > 0:
        return float("nan")
    for _ in range(200):
        mid = (lo + hi) / 2
        f_mid = npv(mid)
        if abs(f_mid) < tol:
            return mid
        if f_lo * f_mid < 0:
            hi, f_hi = mid, f_mid
        else:
            lo, f_lo = mid, f_mid
    return (lo + hi) / 2


def investment_cash_flows(p: dict, price_growth: list[float]) -> list[float]:
    """Flux annuels d'un investissement locatif financé à crédit.

    p : dictionnaire de paramètres (voir DEFAULTS dans build_data.py)
    price_growth : croissance annuelle du prix du bien, une valeur par année
    """
    cost = p["price"] * (1 + p["notary"]) + p["works"]
    loan = max(cost - p["down"], 0.0)
    pmt = monthly_payment(loan, p["rate"], p["years"]) if loan > 0 else 0.0
    ins = loan * p["insurance"] / 12
    flows = [-p["down"]]
    value, rent = p["price"], p["rent"] * 12
    for year in range(1, p["horizon"] + 1):
        rent_in = rent * (12 - p["vacancy"]) / 12 * (1 - p["mgmt"])
        debt = 12 * (pmt + ins) if year <= p["years"] else 0.0
        flows.append(rent_in - p["charges"] - p["tax"] - debt)
        value *= 1 + price_growth[year - 1]
        rent *= 1 + p["rent_growth"]
    months = min(p["horizon"], p["years"]) * 12
    balance = remaining_balance(loan, p["rate"], p["years"], months) if loan > 0 else 0.0
    flows[-1] += value * (1 - p["resale_fees"]) - balance
    return flows


def monte_carlo_irr(p: dict, mu: float, sigma: float, n: int = 2000, seed: int = 7) -> np.ndarray:
    """Distribution du TRI quand la croissance annuelle des prix suit une loi
    normale N(mu, sigma) estimée sur l'indice Notaires-Insee."""
    rng = np.random.default_rng(seed)
    out = np.empty(n)
    for i in range(n):
        g = rng.normal(mu, sigma, p["horizon"])
        out[i] = irr(investment_cash_flows(p, list(g)))
    return out


# ---------------------------------------------------------------------------
# Statistiques de performance
# ---------------------------------------------------------------------------
def cagr(returns: list[float]) -> float:
    """Taux de croissance annuel composé à partir de rendements annuels."""
    g = np.prod([1 + r for r in returns])
    return g ** (1 / len(returns)) - 1


def volatility(returns: list[float]) -> float:
    """Écart-type (échantillon) des rendements annuels."""
    return float(np.std(returns, ddof=1))


def sharpe(returns: list[float], rf: list[float]) -> float:
    """Ratio de Sharpe annuel : moyenne des excès de rendement / leur écart-type."""
    ex = np.array(returns) - np.array(rf)
    return float(ex.mean() / ex.std(ddof=1))


def max_drawdown(returns: list[float]) -> float:
    """Perte maximale depuis un plus-haut (sur la courbe de valeur annuelle)."""
    v = np.cumprod([1 + r for r in returns])
    v = np.insert(v, 0, 1.0)
    peak = np.maximum.accumulate(v)
    return float((v / peak - 1).min())


if __name__ == "__main__":
    # Petit test de cohérence
    assert abs(monthly_payment(200_000, 0.0321, 20) - 1_130.34) < 0.01
    assert abs(irr([-100, 10, 110]) - 0.10) < 1e-6
    print("ok")
