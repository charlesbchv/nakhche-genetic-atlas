"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import useSWR from "swr";
import {
  BadgeDelta,
  BarList,
  Button,
  Card,
  Flex,
  Grid,
  Metric,
  Select,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Text,
  TextInput,
  Title,
  DonutChart
} from "@tremor/react";
import Image from "next/image";
import { AlertTriangle, Info, RefreshCw, Search, Upload, Edit, Plus, Trash2, History, X, Settings } from "lucide-react";
import { GROUP_LOOKUP, GROUPS, type GroupSlug } from "@/lib/groups";
import { computeHaplogroupDistribution } from "@/lib/stats";
import { clsx } from "clsx";
import type { GeneticSample, GroupResponse } from "@/types/genetics";
import { useLanguage } from "@/components/language-provider";

type DashboardProps = {
  initialGroup: GroupSlug;
  initialData: GroupResponse;
};

class FetchError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const fetcher = async (url: string): Promise<GroupResponse> => {
  const res = await fetch(url);
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* non-JSON error body */
    }
    throw new FetchError(message, res.status);
  }
  return res.json();
};

const computeMarkerMatrix = (samples: GeneticSample[]) => {
  const markerTotals: Record<
    string,
    { total: number; count: number; min: number; max: number }
  > = {};

  samples.forEach((sample) => {
    Object.entries(sample.markers || {}).forEach(([marker, value]) => {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) {
        return;
      }
      const entry = markerTotals[marker] ?? {
        total: 0,
        count: 0,
        min: Number.POSITIVE_INFINITY,
        max: Number.NEGATIVE_INFINITY
      };
      entry.total += numeric;
      entry.count += 1;
      entry.min = Math.min(entry.min, numeric);
      entry.max = Math.max(entry.max, numeric);
      markerTotals[marker] = entry;
    });
  });

  return Object.entries(markerTotals)
    .map(([marker, { total, count, min, max }]) => ({
      marker,
      average: total / count,
      min,
      max,
      count
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
};

const markerIntensity = (value: number, min: number, max: number) => {
  if (max === min) {
    return 0.5;
  }
  return (value - min) / (max - min);
};

const PAGE_SIZE_OPTIONS = [30, 60, 90];

// Commonly used STR markers for quick inputs
const STANDARD_MARKERS = [
  "DYS393", "DYS390", "DYS19", "DYS391", 
  "DYS385a", "DYS385b", "DYS426", "DYS388", 
  "DYS439", "DYS389I", "DYS392", "DYS389II"
];

export const Dashboard = ({ initialGroup, initialData }: DashboardProps) => {
  const { t, formatDate, formatNumber } = useLanguage();

  const [selectedGroup, setSelectedGroup] = useState<GroupSlug>(initialGroup);
  const [refreshing, setRefreshing] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string } | null>(
    null
  );
  const [searchDraft, setSearchDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal Dialog States
  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);

  // Active item state
  const [editingSample, setEditingSample] = useState<GeneticSample | null>(null);
  const [scrapeRuns, setScrapeRuns] = useState<any[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(false);

  // Sample Form States
  const [sampleProjectCode, setSampleProjectCode] = useState("");
  const [sampleParticipant, setSampleParticipant] = useState("");
  const [samplePaternalAncestor, setSamplePaternalAncestor] = useState("");
  const [sampleHaplogroup, setSampleHaplogroup] = useState("");
  const [sampleHaploRoot, setSampleHaploRoot] = useState("");
  const [sampleRegion, setSampleRegion] = useState("");
  const [sampleMarkers, setSampleMarkers] = useState<Record<string, string>>({});
  const [customMarkerName, setCustomMarkerName] = useState("");
  const [customMarkerValue, setCustomMarkerValue] = useState("");

  // Group Form States
  const [groupTitle, setGroupTitle] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [groupSourceUrl, setGroupSourceUrl] = useState("");
  const [groupFlagAsset, setGroupFlagAsset] = useState("");

  const {
    data: latestData,
    error,
    isLoading,
    isValidating,
    mutate
  } = useSWR<GroupResponse>(`/api/genetic/${selectedGroup}`, fetcher, {
    fallbackData: selectedGroup === initialGroup ? initialData : undefined,
    keepPreviousData: true,
    revalidateOnFocus: false,
    refreshInterval: 1000 * 60 * 5
  });

  const resolvedData = latestData ?? (selectedGroup === initialGroup ? initialData : null);
  const hasData = Boolean(resolvedData && resolvedData.samples.length > 0);

  // Dynamic Group Meta
  const defaultTitleKey = `groups.${selectedGroup}.title`;
  const defaultSubtitleKey = `groups.${selectedGroup}.subtitle`;
  const displayTitle = resolvedData?.title ?? t(defaultTitleKey) ?? GROUP_LOOKUP[selectedGroup]?.title ?? "Group";
  const displaySubtitle = resolvedData?.description ?? t(defaultSubtitleKey) ?? GROUP_LOOKUP[selectedGroup]?.subtitle;
  const displaySourceUrl = resolvedData?.sourceUrl ?? GROUP_LOOKUP[selectedGroup]?.sourceUrl;
  const flag = resolvedData?.flagAsset ?? GROUP_LOOKUP[selectedGroup]?.flag ?? "/assets/flags/chechnya.png";

  const normalizedSamples = useMemo(() => {
    if (!resolvedData) return [] as GeneticSample[];
    const seen = new Map<string, GeneticSample>();
    resolvedData.samples.forEach((sample) => {
      if (!seen.has(sample.id)) {
        seen.set(sample.id, sample);
      }
    });
    return Array.from(seen.values());
  }, [resolvedData]);

  const filteredSamples = useMemo(() => {
    if (!searchQuery.trim()) {
      return normalizedSamples;
    }
    const needle = searchQuery.toLowerCase();
    return normalizedSamples.filter((sample) =>
      [
        sample.haplogroup,
        sample.haplogroupRoot ?? "",
        sample.region ?? "",
        sample.participant ?? "",
        sample.paternalAncestor ?? "",
        sample.projectCode ?? ""
      ].some((field) => field.toLowerCase().includes(needle))
    );
  }, [normalizedSamples, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredSamples.length / pageSize));
  const paginatedSamples = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSamples.slice(start, start + pageSize);
  }, [filteredSamples, currentPage, pageSize]);
  const startIndex = filteredSamples.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex =
    filteredSamples.length === 0 ? 0 : Math.min(filteredSamples.length, currentPage * pageSize);

  const markerMatrix = useMemo(() => computeMarkerMatrix(normalizedSamples), [normalizedSamples]);
  const statsSeries = useMemo(
    () =>
      computeHaplogroupDistribution(normalizedSamples).map((item) => ({
        name: item.haplogroup,
        value: item.percentage
      })),
    [normalizedSamples]
  );

  const sampleSize = normalizedSamples.length;
  const lastUpdated = resolvedData ? formatDate(resolvedData.timestamp) : "—";

  const handleGroupChange = useCallback((value?: string) => {
    if (!value) return;
    setSelectedGroup(value as GroupSlug);
    setStatus(null);
  }, []);

  const triggerRefresh = useCallback(async () => {
    setRefreshing(true);
    setStatus(null);
    try {
      const response = await fetch("/api/genetic/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group: selectedGroup })
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? t("dashboard.refreshError"));
      }

      const payload = await response.json();
      await mutate();
      const count = payload.sampleCount ?? payload.totalSampleCount ?? 0;
      setStatus({ tone: "success", message: t("dashboard.refreshSuccess", { count }) });
    } catch (err) {
      setStatus({
        tone: "error",
        message: err instanceof Error ? err.message : t("dashboard.refreshError")
      });
    } finally {
      setRefreshing(false);
    }
  }, [selectedGroup, mutate, t]);

  const handleImportFile = useCallback(
    async (file: File) => {
      setImporting(true);
      setStatus(null);
      try {
        const content = await file.text();
        const format = file.name.toLowerCase().endsWith(".json") ? "json" : "csv";
        const response = await fetch("/api/genetic/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ group: selectedGroup, format, content })
        });
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.error ?? t("dashboard.importError"));
        }
        const payload = await response.json();
        await mutate();
        setStatus({
          tone: "success",
          message: t("dashboard.importSuccess", { count: payload.count, title: displayTitle })
        });
      } catch (err) {
        setStatus({
          tone: "error",
          message: err instanceof Error ? err.message : t("dashboard.importError")
        });
      } finally {
        setImporting(false);
      }
    },
    [selectedGroup, mutate, displayTitle, t]
  );

  // Fetch Scrape Runs logs
  const fetchScrapeRuns = useCallback(async () => {
    setLoadingRuns(true);
    try {
      const res = await fetch(`/api/genetic/runs/${selectedGroup}`);
      if (res.ok) {
        const data = await res.json();
        setScrapeRuns(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRuns(false);
    }
  }, [selectedGroup]);

  // Open Sample Modal
  const openSampleModal = (sample: GeneticSample | null) => {
    setEditingSample(sample);
    if (sample) {
      setSampleProjectCode(sample.projectCode);
      setSampleParticipant(sample.participant || "");
      setSamplePaternalAncestor(sample.paternalAncestor || "");
      setSampleHaplogroup(sample.haplogroup);
      setSampleHaploRoot(sample.haplogroupRoot || "");
      setSampleRegion(sample.region || "");
      setSampleMarkers(sample.markers || {});
    } else {
      setSampleProjectCode("");
      setSampleParticipant("");
      setSamplePaternalAncestor("");
      setSampleHaplogroup("");
      setSampleHaploRoot("");
      setSampleRegion("");
      setSampleMarkers({});
    }
    setCustomMarkerName("");
    setCustomMarkerValue("");
    setIsSampleModalOpen(true);
  };

  // Save Sample
  const handleSaveSample = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = Boolean(editingSample);
      const url = "/api/genetic/samples";
      const method = isEdit ? "PATCH" : "POST";
      const payload = {
        id: editingSample?.dbId,
        group: selectedGroup,
        projectCode: sampleProjectCode,
        participant: sampleParticipant || null,
        haplogroup: sampleHaplogroup,
        haplogroupRoot: sampleHaploRoot || null,
        paternalAncestor: samplePaternalAncestor || null,
        region: sampleRegion || null,
        markers: sampleMarkers
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || t("admin.sampleModal.saveError"));
      }

      await mutate();
      setIsSampleModalOpen(false);
      setStatus({
        tone: "success",
        message: isEdit ? t("admin.sampleModal.updatedSuccess") : t("admin.sampleModal.createdSuccess")
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : t("admin.sampleModal.saveError"));
    }
  };

  // Delete Sample
  const handleDeleteSample = async () => {
    if (!editingSample || !confirm(t("admin.sampleModal.deleteConfirm"))) return;
    try {
      const res = await fetch(`/api/genetic/samples?id=${editingSample.dbId}`, {
        method: "DELETE"
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || t("admin.sampleModal.deleteError"));
      }
      await mutate();
      setIsSampleModalOpen(false);
      setStatus({ tone: "success", message: t("admin.sampleModal.deletedSuccess") });
    } catch (err) {
      alert(err instanceof Error ? err.message : t("admin.sampleModal.deleteError"));
    }
  };

  // Open Group Modal
  const openGroupModal = () => {
    setGroupTitle(displayTitle || "");
    setGroupDesc(displaySubtitle || "");
    setGroupSourceUrl(displaySourceUrl || "");
    setGroupFlagAsset(flag || "");
    setIsGroupModalOpen(true);
  };

  // Save Group
  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/genetic/groups/${selectedGroup}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: groupTitle,
          description: groupDesc,
          sourceUrl: groupSourceUrl,
          flagAsset: groupFlagAsset
        })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || t("admin.groupModal.updateError"));
      }
      await mutate();
      setIsGroupModalOpen(false);
      setStatus({ tone: "success", message: t("admin.groupModal.updatedSuccess") });
    } catch (err) {
      alert(err instanceof Error ? err.message : t("admin.groupModal.updateError"));
    }
  };

  const addCustomMarker = () => {
    if (!customMarkerName.trim() || !customMarkerValue.trim()) return;
    setSampleMarkers((prev) => ({
      ...prev,
      [customMarkerName.trim()]: customMarkerValue.trim()
    }));
    setCustomMarkerName("");
    setCustomMarkerValue("");
  };

  const removeMarker = (key: string) => {
    setSampleMarkers((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const distributionCopy =
    statsSeries.length > 0
      ? t("dashboard.topHaplogroupLabel", {
          haplogroup: statsSeries[0]?.name,
          percentage: statsSeries[0]?.value
        })
      : t("dashboard.distributionUnavailable");

  useEffect(() => {
    if (!status) return;
    const timeout = window.setTimeout(() => setStatus(null), 6000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  useEffect(() => {
    setSearchDraft("");
    setSearchQuery("");
    setCurrentPage(1);
  }, [selectedGroup]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const showInitialLoader = isLoading && !resolvedData;

  return (
    <div className="flex flex-1 flex-col space-y-6">
      {/* Top Banner and Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="relative group/flag shrink-0 mt-1">
            <Image
              src={flag}
              alt=""
              width={44}
              height={30}
              className="rounded border border-zinc-200 dark:border-zinc-700"
            />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {displayTitle}
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="group-select">
                  Select a group
                </label>
                <Select
                  id="group-select"
                  value={selectedGroup}
                  onValueChange={handleGroupChange}
                  className="w-44"
                >
                  {GROUPS.map((group) => (
                    <SelectItem key={group.slug} value={group.slug}>
                      {t(`groups.${group.slug}.title`) || group.title}
                    </SelectItem>
                  ))}
                </Select>

                {/* New Sample Button
                <button
                  type="button"
                  onClick={() => openSampleModal(null)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 px-3 text-xs font-medium text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-zinc-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t("dashboard.addSample")}
                </button>
                */}

                {/* Import File Button */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      handleImportFile(file);
                    }
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importing || refreshing}
                  aria-busy={importing}
                  title={t("dashboard.importTooltip")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:cursor-not-allowed disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Upload className={clsx("h-3.5 w-3.5", importing && "animate-pulse")} aria-hidden />
                  {importing ? t("dashboard.importing") : t("dashboard.import")}
                </button>

                {/* Scrape History Button */}
                <button
                  type="button"
                  onClick={() => {
                    fetchScrapeRuns();
                    setIsLogsModalOpen(true);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 transition dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  title={t("dashboard.scrapeHistoryTooltip")}
                >
                  <History className="h-4 w-4" />
                </button>

                {/* Group Settings Button */}
                <button
                  type="button"
                  onClick={openGroupModal}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 transition dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  title={t("dashboard.groupSettingsTooltip")}
                >
                  <Settings className="h-4 w-4" />
                </button>

                {/* Refresh Button */}
                <button
                  type="button"
                  onClick={triggerRefresh}
                  disabled={refreshing || importing}
                  aria-busy={refreshing}
                  className={clsx(
                    "inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-600 dark:bg-white dark:text-zinc-900 px-3.5 text-xs font-medium text-white shadow-sm transition hover:bg-blue-700 dark:hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:cursor-not-allowed disabled:opacity-70",
                    refreshing && "opacity-80"
                  )}
                >
                  <RefreshCw className={clsx("h-3.5 w-3.5", refreshing && "animate-spin")} aria-hidden />
                  {refreshing ? t("dashboard.refreshing") : t("dashboard.refresh")}
                </button>
              </div>
            </div>

            <Text className="text-zinc-600 dark:text-zinc-300">
              {displaySubtitle}
            </Text>
          </div>
        </div>

        {isValidating && !refreshing && (
          <span className="sr-only" role="status">
            {t("common.updating")}
          </span>
        )}
      </div>

      {/* Action Statuses */}
      <div aria-live="polite">
        {status && (
          <div
            role={status.tone === "error" ? "alert" : "status"}
            className={clsx(
              "flex items-start gap-2 rounded-lg border px-4 py-3 text-sm",
              status.tone === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            )}
          >
            {status.tone === "error" && (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            )}
            <span>{status.message}</span>
          </div>
        )}
      </div>

      {hasData && resolvedData?.lastRun?.status === "FAILURE" && (
        <div
          role="note"
          className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            {t("dashboard.sourceNotRefreshed", { date: lastUpdated })}
          </span>
        </div>
      )}

      {error && !hasData && (
        <Card className="border-rose-200 dark:border-rose-900/60">
          <Flex alignItems="start" className="gap-3">
            <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden />
            <div>
              <Title className="text-rose-800 dark:text-rose-200">{t("dashboard.unableToLoadData")}</Title>
              <Text className="mt-1 text-rose-700 dark:text-rose-300">
                {error instanceof Error ? error.message : "Something went wrong."}
              </Text>
              <Button className="mt-4" variant="secondary" onClick={() => mutate()}>
                {t("common.retry")}
              </Button>
            </div>
          </Flex>
        </Card>
      )}

      {showInitialLoader && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-zinc-800/60" />
          <div className="h-64 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-zinc-800/60" />
        </div>
      )}

      {!showInitialLoader && !(error && !hasData) && (
        <>
          {/* Charts Row */}
          <Grid numItemsMd={2} className="gap-6">
            <Card>
              <Title>{t("dashboard.distributionTitle")}</Title>
              <Text>{distributionCopy}</Text>
              <DonutChart
                className="mt-6"
                data={statsSeries}
                index="name"
                category="value"
                valueFormatter={(number: number) => `${number}%`}
                colors={["blue", "cyan", "violet", "indigo", "emerald", "rose"]}
                noDataText={t("dashboard.noDistributionData")}
              />
            </Card>
            <Card>
              <Title>{t("dashboard.highlightsTitle")}</Title>
              <Text>{t("dashboard.highlightsDescription")}</Text>
              <div className="mt-6">
                {statsSeries.length > 0 ? (
                  <BarList
                    data={statsSeries}
                    valueFormatter={(value: number) => `${value}%`}
                  />
                ) : (
                  <Text className="text-zinc-500 dark:text-zinc-400">
                    {t("dashboard.noDistributionData")}
                  </Text>
                )}
              </div>
            </Card>
          </Grid>

          {/* STR Trends & Info */}
          <Grid numItemsMd={2} className="gap-6">
            <Card>
              <Title>{t("dashboard.trendsTitle")}</Title>
              <Text>
                {t("dashboard.trendsDescription", { count: sampleSize })}
              </Text>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {markerMatrix.length === 0 && (
                  <Text className="col-span-full text-zinc-500 dark:text-zinc-400">
                    {t("dashboard.noMarkerData")}
                  </Text>
                )}
                {markerMatrix.map((marker) => {
                  const intensity = markerIntensity(marker.average, marker.min, marker.max);
                  const lightStart = `rgba(148, 197, 255, ${0.22 + intensity * 0.45})`;
                  const lightEnd = `rgba(59, 130, 246, ${0.3 + intensity * 0.4})`;
                  const darkStart = `rgba(56, 189, 248, ${0.28 + intensity * 0.35})`;
                  const darkEnd = `rgba(37, 99, 235, ${0.38 + intensity * 0.35})`;
                  const markerStyle: CSSProperties = {
                    "--marker-bg-light": `linear-gradient(135deg, ${lightStart} 0%, ${lightEnd} 100%)`,
                    "--marker-bg-dark": `linear-gradient(135deg, ${darkStart} 0%, ${darkEnd} 100%)`,
                    "--marker-border-light": `rgba(148, 163, 184, ${0.35 + intensity * 0.2})`,
                    "--marker-border-dark": `rgba(71, 85, 105, ${0.45 + intensity * 0.2})`
                  } as CSSProperties;
                  return (
                    <div
                      key={marker.marker}
                      className="rounded-xl border border-[color:var(--marker-border-light)] bg-[image:var(--marker-bg-light)] p-3 text-sm dark:border-[color:var(--marker-border-dark)] dark:bg-[image:var(--marker-bg-dark)]"
                      style={markerStyle}
                    >
                      <Text className="font-semibold text-zinc-900 dark:text-zinc-50">
                        {marker.marker}
                      </Text>
                      <Text className="text-xs text-zinc-700 dark:text-zinc-200">
                        {t("dashboard.avgLabel", { val: marker.average.toFixed(1) })}
                      </Text>
                      <BadgeDelta
                        className="mt-2"
                        deltaType={
                          marker.average > (marker.min + marker.max) / 2 ? "increase" : "decrease"
                        }
                        size="xs"
                      >
                        {t("dashboard.rangeLabel", { min: marker.min.toFixed(0), max: marker.max.toFixed(0) })}
                      </BadgeDelta>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card>
              <Title>{t("dashboard.snapshotTitle")}</Title>
              <Flex className="mt-4" alignItems="start">
                <div>
                  <Metric>{formatNumber(sampleSize)}</Metric>
                  <Text>{t("dashboard.samplesIndexedLabel")}</Text>
                </div>
                <BadgeDelta deltaType="moderateIncrease">{t("dashboard.updatedLabel", { date: lastUpdated })}</BadgeDelta>
              </Flex>
              <Text className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
                {t("dashboard.sourceLabel")}{" "}
                <a
                  className="text-blue-600 underline hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-100"
                  href={displaySourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("dashboard.sourceFtdna")}
                </a>
              </Text>
            </Card>
          </Grid>

          {/* Individual Samples Table */}
          <Card>
            <Title>{t("dashboard.tableTitle")}</Title>
            <Text>
              {t("dashboard.tableDescription")}
            </Text>
            <form
              className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center"
              onSubmit={(event) => {
                event.preventDefault();
                setSearchQuery(searchDraft.trim());
                setCurrentPage(1);
              }}
              role="search"
            >
              <label className="sr-only" htmlFor="sample-search">
                {t("common.search")}
              </label>
              <TextInput
                id="sample-search"
                icon={Search}
                value={searchDraft}
                onValueChange={setSearchDraft}
                placeholder={t("dashboard.searchPlaceholder")}
                className="w-full sm:flex-1"
              />
              <div className="flex items-center gap-2">
                <Button type="submit">{t("common.search")}</Button>
                {searchQuery && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setSearchDraft("");
                      setSearchQuery("");
                      setCurrentPage(1);
                    }}
                  >
                    {t("common.clear")}
                  </Button>
                )}
              </div>
            </form>
            <Flex className="mt-4 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Text className="text-sm text-zinc-600 dark:text-zinc-300" aria-live="polite">
                {filteredSamples.length === 0
                  ? t("dashboard.noSamples")
                  : t("dashboard.showingResults", { start: startIndex, end: endIndex, total: filteredSamples.length })}
              </Text>
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="page-size">
                  Results per page
                </label>
                <Select
                  id="page-size"
                  className="w-32"
                  value={pageSize.toString()}
                  onValueChange={(value) => {
                    const parsed = Number(value);
                    if (Number.isFinite(parsed)) {
                      setPageSize(parsed);
                      setCurrentPage(1);
                    }
                  }}
                >
                  {PAGE_SIZE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option.toString()}>
                      {t("dashboard.perPage", { count: option })}
                    </SelectItem>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentPage === 1 || filteredSamples.length === 0}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                >
                  {t("dashboard.prev")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentPage >= totalPages || filteredSamples.length === 0}
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                >
                  {t("dashboard.next")}
                </Button>
              </div>
            </Flex>
            {filteredSamples.length > 0 ? (
              <div className="mt-6 overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>{t("dashboard.colId")}</TableHeaderCell>
                      <TableHeaderCell>{t("dashboard.colParticipant")}</TableHeaderCell>
                      <TableHeaderCell>{t("dashboard.colPaternalAncestor")}</TableHeaderCell>
                      <TableHeaderCell>{t("dashboard.colHaplogroup")}</TableHeaderCell>
                      <TableHeaderCell>{t("dashboard.colHaploRoot")}</TableHeaderCell>
                      <TableHeaderCell>{t("dashboard.colRegion")}</TableHeaderCell>
                      <TableHeaderCell>{t("dashboard.colLastUpdated")}</TableHeaderCell>
                      <TableHeaderCell className="text-right">{t("dashboard.colActions")}</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedSamples.map((sample) => (
                      <TableRow
                        key={sample.id}
                        className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                        onClick={() => openSampleModal(sample)}
                      >
                        <TableCell className="font-medium text-blue-600 dark:text-zinc-100">{sample.projectCode}</TableCell>
                        <TableCell>{sample.participant ?? t("dashboard.hiddenParticipant")}</TableCell>
                        <TableCell>{sample.paternalAncestor ?? "—"}</TableCell>
                        <TableCell>{sample.haplogroup}</TableCell>
                        <TableCell>{sample.haplogroupRoot ?? "—"}</TableCell>
                        <TableCell>{sample.region ?? "—"}</TableCell>
                        <TableCell>{formatDate(sample.updatedAt)}</TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openSampleModal(sample)}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-850 dark:hover:text-white transition"
                            title={t("dashboard.editSampleTooltip")}
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="mt-6 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                {searchQuery
                  ? t("dashboard.noSearchMatches")
                  : t("dashboard.noSamplesInGroup")}
              </div>
            )}
          </Card>
        </>
      )}

      {/* ====================================================== */}
      {/* 1. DIALOG: CREATE/EDIT/DELETE SAMPLE                   */}
      {/* ====================================================== */}
      {isSampleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {editingSample ? t("admin.sampleModal.editTitle", { code: editingSample.projectCode }) : t("admin.sampleModal.addTitle")}
              </h3>
              <button
                type="button"
                onClick={() => setIsSampleModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content */}
            <form onSubmit={handleSaveSample} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                    {t("admin.sampleModal.projectCode")}
                  </label>
                  <input
                    type="text"
                    required
                    value={sampleProjectCode}
                    onChange={(e) => setSampleProjectCode(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                    placeholder={t("admin.sampleModal.projectCodePlaceholder")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                    {t("admin.sampleModal.participant")}
                  </label>
                  <input
                    type="text"
                    value={sampleParticipant}
                    onChange={(e) => setSampleParticipant(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                    placeholder={t("admin.sampleModal.participantPlaceholder")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                    {t("admin.sampleModal.paternalAncestor")}
                  </label>
                  <input
                    type="text"
                    value={samplePaternalAncestor}
                    onChange={(e) => setSamplePaternalAncestor(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                    placeholder={t("admin.sampleModal.paternalAncestorPlaceholder")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                    {t("admin.sampleModal.haplogroup")}
                  </label>
                  <input
                    type="text"
                    required
                    value={sampleHaplogroup}
                    onChange={(e) => setSampleHaplogroup(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                    placeholder={t("admin.sampleModal.haplogroupPlaceholder")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                    {t("admin.sampleModal.haploRoot")}
                  </label>
                  <input
                    type="text"
                    value={sampleHaploRoot}
                    onChange={(e) => setSampleHaploRoot(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                    placeholder={t("admin.sampleModal.haploRootPlaceholder")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                    {t("admin.sampleModal.region")}
                  </label>
                  <input
                    type="text"
                    value={sampleRegion}
                    onChange={(e) => setSampleRegion(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                    placeholder={t("admin.sampleModal.regionPlaceholder")}
                  />
                </div>
              </div>

              {/* STR Markers Subsection */}
              <div>
                <h4 className="text-sm font-bold text-zinc-950 dark:text-white mb-3">
                  {t("admin.sampleModal.strMarkersTitle")}
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {STANDARD_MARKERS.map((marker) => (
                    <div key={marker}>
                      <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">
                        {marker}
                      </label>
                      <input
                        type="text"
                        value={sampleMarkers[marker] || ""}
                        onChange={(e) =>
                          setSampleMarkers((prev) => ({
                            ...prev,
                            [marker]: e.target.value
                          }))
                        }
                        className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-zinc-500"
                        placeholder="—"
                      />
                    </div>
                  ))}
                  {/* Render any non-standard markers current sample has */}
                  {Object.keys(sampleMarkers)
                    .filter((m) => !STANDARD_MARKERS.includes(m))
                    .map((marker) => (
                      <div key={marker} className="relative group">
                        <label className="block text-[10px] font-bold text-indigo-500 dark:text-indigo-400 mb-0.5 flex justify-between items-center">
                          {marker}
                          <button
                            type="button"
                            onClick={() => removeMarker(marker)}
                            className="text-rose-500 hover:text-rose-700 ml-1"
                          >
                            ×
                          </button>
                        </label>
                        <input
                          type="text"
                          value={sampleMarkers[marker] || ""}
                          onChange={(e) =>
                            setSampleMarkers((prev) => ({
                              ...prev,
                              [marker]: e.target.value
                            }))
                          }
                          className="w-full rounded border border-indigo-300 dark:border-indigo-800 bg-transparent px-2 py-1 text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    ))}
                </div>

                {/* Add Custom Marker Control */}
                <div className="mt-4 flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">
                      {t("admin.sampleModal.newMarkerName")}
                    </label>
                    <input
                      type="text"
                      value={customMarkerName}
                      onChange={(e) => setCustomMarkerName(e.target.value)}
                      className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs text-zinc-950 dark:text-white focus:outline-none"
                      placeholder={t("admin.sampleModal.newMarkerNamePlaceholder")}
                    />
                  </div>
                  <div className="w-24">
                    <label className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 mb-0.5">
                      {t("admin.sampleModal.newMarkerValue")}
                    </label>
                    <input
                      type="text"
                      value={customMarkerValue}
                      onChange={(e) => setCustomMarkerValue(e.target.value)}
                      className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs text-zinc-950 dark:text-white focus:outline-none"
                      placeholder={t("admin.sampleModal.newMarkerValuePlaceholder")}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addCustomMarker}
                    className="inline-flex h-7 items-center bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs px-3 rounded font-medium dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200"
                  >
                    {t("admin.sampleModal.addMarker")}
                  </button>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <div>
                  {editingSample && (
                    <button
                      type="button"
                      onClick={handleDeleteSample}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                      {t("admin.sampleModal.deleteSample")}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSampleModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 border border-zinc-200 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800 rounded-md"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 dark:bg-white dark:text-zinc-900 hover:bg-blue-700 dark:hover:bg-zinc-200 rounded-md shadow-sm"
                  >
                    {t("common.save")}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================== */}
      {/* 2. DIALOG: EDIT GENETIC GROUP                          */}
      {/* ====================================================== */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg border border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {t("admin.groupModal.title")}
              </h3>
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGroup} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  {t("admin.groupModal.titleLabel")}
                </label>
                <p className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 px-3 py-2 text-sm text-zinc-500 dark:text-zinc-400">
                  {displayTitle}
                </p>
                <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                  {t("admin.groupModal.titleFixed")}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  {t("admin.groupModal.subtitleLabel")}
                </label>
                <textarea
                  rows={3}
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  {t("admin.groupModal.sourceUrlLabel")}
                </label>
                <input
                  type="url"
                  required
                  value={groupSourceUrl}
                  onChange={(e) => setGroupSourceUrl(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  {t("admin.groupModal.flagAssetLabel")}
                </label>
                <input
                  type="text"
                  value={groupFlagAsset}
                  onChange={(e) => setGroupFlagAsset(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  placeholder={t("admin.groupModal.flagAssetPlaceholder")}
                />
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 border border-zinc-200 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800 rounded-md"
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 dark:bg-white dark:text-zinc-900 hover:bg-blue-700 dark:hover:bg-zinc-200 rounded-md shadow-sm"
                >
                  {t("common.saveChanges")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================== */}
      {/* 3. DIALOG: SCRAPE AUDIT RUN HISTORY LOGS               */}
      {/* ====================================================== */}
      {isLogsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-xl border border-zinc-200 dark:border-zinc-800 flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {t("admin.logsModal.title")}
              </h3>
              <button
                type="button"
                onClick={() => setIsLogsModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingRuns ? (
                <div className="space-y-3">
                  <div className="h-10 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
                  <div className="h-10 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
                  <div className="h-10 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
                </div>
              ) : scrapeRuns.length === 0 ? (
                <div className="text-center py-6 text-sm text-zinc-500 dark:text-zinc-400">
                  {t("admin.logsModal.noLogs")}
                </div>
              ) : (
                <div className="space-y-4">
                  {scrapeRuns.map((run) => (
                    <div
                      key={run.id}
                      className="border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 flex flex-col gap-2 bg-zinc-50/50 dark:bg-zinc-950/20"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                          ID: {run.id}
                        </span>
                        <span
                          className={clsx(
                            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                            run.status === "SUCCESS" && "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400",
                            run.status === "FAILURE" && "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400",
                            run.status === "PENDING" && "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                          )}
                        >
                          {run.status === "SUCCESS" ? t("admin.logsModal.statusSuccess") : run.status === "FAILURE" ? t("admin.logsModal.statusFailure") : t("admin.logsModal.statusPending")}
                        </span>
                      </div>

                      <div className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1">
                        <div>
                          <strong>{t("admin.logsModal.started")}</strong> {formatDate(run.startedAt, { dateStyle: "short", timeStyle: "short" })}
                        </div>
                        {run.finishedAt && (
                          <div>
                            <strong>{t("admin.logsModal.finished")}</strong> {formatDate(run.finishedAt, { dateStyle: "short", timeStyle: "short" })}
                          </div>
                        )}
                        {run.error && (
                          <div className="mt-2 text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20 p-2 rounded text-xs border border-rose-100 dark:border-rose-900/40">
                            <strong>{t("admin.logsModal.error")}</strong> {run.error}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsLogsModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-md"
              >
                {t("common.close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
