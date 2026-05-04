// analytics.period.helper.ts

/**
 * Intervalles fixes supportés
 */
export type FixedInterval = 'day' | 'week' | 'month' | 'year';

/**
 * Représente une fenêtre temporelle résolue
 */
export interface ResolvedPeriod {
  from: Date;
  to: Date;
  label: string; // ex: "Mai 2025", "Semaine 18", "2025-05-04"
}

/**
 * Paire période courante / période précédente comparable
 */
export interface PeriodPair {
  current: ResolvedPeriod;
  previous: ResolvedPeriod;
}

/**
 * Métrique avec comparaison période précédente
 */
export interface ComparedMetric {
  current: number;
  previous: number;
  evolutionPercent: number | null; // null si previous = 0
  delta: number;
}

/**
 * Version étendue du dashboard manager avec comparaisons
 */
export interface ManagerDashboardComparison {
  period: {
    current: { from: string; to: string; label: string };
    previous: { from: string; to: string; label: string };
  };
  revenue: {
    total: ComparedMetric;
    averageOrderValue: ComparedMetric;
  };
  orders: {
    total: ComparedMetric;
    averageOrderValue: ComparedMetric;
  };
  conversion: {
    cartToOrderRate: ComparedMetric;
    totalCarts: ComparedMetric;
    totalOrders: ComparedMetric;
  };
  satisfaction: {
    averageRating: ComparedMetric;
    totalRatings: ComparedMetric;
  };
  commissions: {
    total: ComparedMetric;
  };
  // Non comparables (snapshot courant uniquement)
  topProducts: Array<{
    id: string;
    name: string;
    totalSold: number;
    revenue: number;
  }>;
  stock: {
    totalValue: number;
    lowStockCount: number;
    criticalStockCount: number;
    evolution: Array<{ date: string; quantity: number }>;
  };
}

/**
 * Helper stateless pour la gestion des périodes analytics
 *
 * Responsabilités :
 *  - Résoudre un intervalle fixe ou une plage libre en { from, to }
 *  - Calculer automatiquement la période précédente comparable
 *  - Construire le label lisible de la période
 */
export class AnalyticsPeriodHelper {
  /**
   * Résoudre une période depuis :
   *  - un intervalle fixe ('day' | 'week' | 'month' | 'year')
   *  - OU une plage libre (from + to)
   *
   * Si les deux sont fournis, la plage libre a priorité.
   */
  static resolve(params: {
    interval?: FixedInterval;
    from?: Date;
    to?: Date;
    referenceDate?: Date; // pour les tests — défaut: now
  }): ResolvedPeriod {
    const ref = params.referenceDate ?? new Date();

    if (params.from && params.to) {
      return {
        from: params.from,
        to: params.to,
        label: this.buildCustomLabel(params.from, params.to),
      };
    }

    if (params.interval) {
      return this.resolveFixedInterval(params.interval, ref);
    }

    // Défaut : mois courant
    return this.resolveFixedInterval('month', ref);
  }

  /**
   * Calcule la période précédente de même durée
   *
   * Pour les intervalles fixes :
   *   - day   → jour précédent
   *   - week  → semaine précédente
   *   - month → mois précédent
   *   - year  → année précédente
   *
   * Pour les plages libres :
   *   - durée identique, décalée en arrière
   */
  static getPreviousPeriod(current: ResolvedPeriod): ResolvedPeriod {
    const durationMs = current.to.getTime() - current.from.getTime();
    const prevTo = new Date(current.from.getTime() - 1); // 1 ms avant le début courant
    const prevFrom = new Date(prevTo.getTime() - durationMs);

    return {
      from: prevFrom,
      to: prevTo,
      label: this.buildCustomLabel(prevFrom, prevTo),
    };
  }

  /**
   * Retourne la paire courant + précédent en une seule opération
   */
  static resolvePair(params: {
    interval?: FixedInterval;
    from?: Date;
    to?: Date;
    referenceDate?: Date;
  }): PeriodPair {
    const current = this.resolve(params);
    const previous = this.getPreviousPeriod(current);
    return { current, previous };
  }

  // ─── Utilitaires de calcul ───────────────────────────────────────────────

  /**
   * Calcule l'évolution en % entre deux valeurs
   * Retourne null si previous = 0 (division par zéro non significative)
   */
  static evolutionPercent(current: number, previous: number): number | null {
    if (previous === 0) return null;
    return Math.round(((current - previous) / previous) * 10000) / 100; // 2 décimales
  }

  /**
   * Construit un ComparedMetric à partir de deux valeurs brutes
   */
  static buildMetric(current: number, previous: number): ComparedMetric {
    return {
      current,
      previous,
      evolutionPercent: this.evolutionPercent(current, previous),
      delta: Math.round((current - previous) * 100) / 100,
    };
  }

  // ─── Résolution intervalles fixes ────────────────────────────────────────

  private static resolveFixedInterval(
    interval: FixedInterval,
    ref: Date,
  ): ResolvedPeriod {
    switch (interval) {
      case 'day':
        return this.resolveDay(ref);
      case 'week':
        return this.resolveWeek(ref);
      case 'month':
        return this.resolveMonth(ref);
      case 'year':
        return this.resolveYear(ref);
    }
  }

  private static resolveDay(ref: Date): ResolvedPeriod {
    const from = new Date(
      ref.getFullYear(),
      ref.getMonth(),
      ref.getDate(),
      0,
      0,
      0,
      0,
    );
    const to = new Date(
      ref.getFullYear(),
      ref.getMonth(),
      ref.getDate(),
      23,
      59,
      59,
      999,
    );
    return {
      from,
      to,
      label: from.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    };
  }

  private static resolveWeek(ref: Date): ResolvedPeriod {
    // Semaine ISO : lundi → dimanche
    const day = ref.getDay(); // 0=dim, 1=lun, ...
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(
      ref.getFullYear(),
      ref.getMonth(),
      ref.getDate() + diffToMonday,
      0,
      0,
      0,
      0,
    );
    const sunday = new Date(monday.getTime() + 6 * 24 * 60 * 60 * 1000);
    sunday.setHours(23, 59, 59, 999);

    const weekNumber = this.getISOWeek(ref);
    return {
      from: monday,
      to: sunday,
      label: `Semaine ${weekNumber} ${ref.getFullYear()}`,
    };
  }

  private static resolveMonth(ref: Date): ResolvedPeriod {
    const from = new Date(ref.getFullYear(), ref.getMonth(), 1, 0, 0, 0, 0);
    const to = new Date(
      ref.getFullYear(),
      ref.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );
    return {
      from,
      to,
      label: from.toLocaleDateString('fr-FR', {
        month: 'long',
        year: 'numeric',
      }),
    };
  }

  private static resolveYear(ref: Date): ResolvedPeriod {
    const from = new Date(ref.getFullYear(), 0, 1, 0, 0, 0, 0);
    const to = new Date(ref.getFullYear(), 11, 31, 23, 59, 59, 999);
    return {
      from,
      to,
      label: `${ref.getFullYear()}`,
    };
  }

  private static buildCustomLabel(from: Date, to: Date): string {
    const opts: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    };
    return `${from.toLocaleDateString('fr-FR', opts)} – ${to.toLocaleDateString('fr-FR', opts)}`;
  }

  /** Numéro de semaine ISO 8601 */
  private static getISOWeek(date: Date): number {
    const tmp = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayNum = (tmp.getDay() + 6) % 7; // lun=0, dim=6
    tmp.setDate(tmp.getDate() - dayNum + 3); // jeudi de la semaine ISO
    const firstThursday = new Date(tmp.getFullYear(), 0, 4);
    return (
      1 +
      Math.round(
        ((tmp.getTime() - firstThursday.getTime()) / 86400000 -
          3 +
          ((firstThursday.getDay() + 6) % 7)) /
          7,
      )
    );
  }
}
