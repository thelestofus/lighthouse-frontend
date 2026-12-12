import { Drawer } from "../../../components/Drawer/Drawer";
import { EvidencePanel } from "../../../components/Evidence/EvidencePanel";
import { Icon } from "../../../components/Icon/Icon";
import { Lines } from "../../../components/Layout/Blocks";
import { traceScopeOf } from "../../../lib/dashboardScope";
import { tracesAvailable } from "../../../services/dashboard";
import { useI18n } from "../../../i18n/useI18n";
import type {
  BusinessUnitRow,
  DashboardKpi,
  DashboardScope,
  DateRange,
} from "../../../services/types/training-ops";
import { KpiTraceSection } from "./KpiTraceSection";
import { panelBigText } from "./kpiText";
import { englishFormat } from "./useEnglishFormat";
import styles from "./Dashboard.module.css";

export type DashboardPanel =
  { kind: "kpi"; kpi: DashboardKpi } | { kind: "unit"; unit: BusinessUnitRow };

interface DashboardPanelsProps {
  panel: DashboardPanel | null;
  scope: DashboardScope;
  interval: DateRange;
  referenceDate: string;
  onClose: () => void;
}

export function DashboardPanels({
  panel,
  scope,
  interval: activity,
  referenceDate,
  onClose,
}: DashboardPanelsProps) {
  const { t, fmt } = useI18n();
  const interval = t(
    "Interval {0} – {1} · reference date {2}",
    fmt.date(activity.from),
    fmt.date(activity.to),
    fmt.date(referenceDate),
  );
  const title =
    panel === null
      ? ""
      : panel.kind === "kpi"
        ? t(panel.kpi.title)
        : t(panel.unit.name);
  return (
    <Drawer open={panel !== null} onClose={onClose} title={title}>
      {panel?.kind === "kpi" && (
        <EvidencePanel
          big={panelBigText(panel.kpi, fmt, t)}
          lead={
            panel.kpi.narrative && (
              <div className={styles.narrative}>
                <Icon name="spark" size={16} strokeWidth={1.5} />
                <span>{t(panel.kpi.narrative)}</span>
              </div>
            )
          }
          how={t(panel.kpi.how)}
          extra={
            <>
              <Lines
                items={panel.kpi.rows.map((row) => ({
                  label: t(row.label),
                  value: englishFormat.number(row.value, row.digits),
                }))}
              />
              {tracesAvailable() && panel.kpi.kpi && (
                <KpiTraceSection
                  kpi={panel.kpi.kpi}
                  scope={traceScopeOf(scope)}
                  period={scope.period}
                />
              )}
            </>
          }
          source={
            panel.kpi.source ? [t(panel.kpi.source), interval] : [interval]
          }
        />
      )}
      {panel?.kind === "unit" && (
        <EvidencePanel
          big={
            panel.unit.compliantRate === null
              ? "N/A"
              : englishFormat.percent(panel.unit.compliantRate)
          }
          how={t(
            "(Compliant + At Risk) / employees with a determinable status × 100. A zero denominator shows N/A.",
          )}
          extra={
            <>
              <Lines
                items={[
                  {
                    label: t("Employees compliant"),
                    value: t(
                      "{0} of {1}",
                      fmt.integer(panel.unit.compliant),
                      fmt.integer(panel.unit.determinable),
                    ),
                  },
                  {
                    label: t("Active people"),
                    value: fmt.integer(panel.unit.activePeople),
                  },
                  {
                    label: t("Hours to clear"),
                    value:
                      panel.unit.hoursToClear === null
                        ? "N/A"
                        : englishFormat.hours(panel.unit.hoursToClear),
                  },
                ]}
              />
              {tracesAvailable() && (
                <KpiTraceSection
                  kpi="EMPLOYEE_RATE"
                  scope={{ type: "BU", key: panel.unit.name }}
                />
              )}
            </>
          }
          source={[
            t(
              "Obligations on 10/12/2026, primary business unit from the HR file",
            ),
          ]}
        />
      )}
    </Drawer>
  );
}
