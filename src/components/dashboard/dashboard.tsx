"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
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
import { GROUP_LOOKUP, GROUPS, type GroupSlug } from "@/lib/groups";
import { clsx } from "clsx";
import type { GeneticSample, GroupResponse, StatsResponse } from "@/types/genetics";

type DashboardProps = {
  initialGroup: GroupSlug;
  initialData: GroupResponse;
  initialStats: StatsResponse;
};

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const toStatsSeries = (stats: StatsResponse) =>
  stats.haplogroupDistribution.map((item) => ({
    name: item.haplogroup,
    value: item.percentage
  }));

const computeMarkerMatrix = (data: GroupResponse) => {
  const markerTotals: Record<
    string,
    {
      total: number;
      count: number;
      min: number;
      max: number;
    }
  > = {};

  data.samples.forEach((sample) => {
    Object.entries(sample.markers).forEach(([marker, value]) => {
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

export const Dashboard = ({ initialGroup, initialData, initialStats }: DashboardProps) => {
  const [selectedGroup, setSelectedGroup] = useState<GroupSlug>(initialGroup);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [refreshCountdown, setRefreshCountdown] = useState<number | null>(null);
  const [searchDraft, setSearchDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: latestData } = useSWR<GroupResponse>(
    `/api/genetic/${selectedGroup}`,
    fetcher,
    {
      fallbackData: initialData,
      refreshInterval: 1000 * 60 * 5
    }
  );

  const { data: latestStats } = useSWR<StatsResponse>(
    `/api/genetic/stats/${selectedGroup}`,
    fetcher,
    {
      fallbackData: initialStats,
      refreshInterval: 1000 * 60 * 5
    }
  );

  const resolvedData = latestData ?? initialData;
  const resolvedStats = latestStats ?? initialStats;
  const normalizedSamples = useMemo(() => {
    const seen = new Map<string, GeneticSample>();
    resolvedData.samples.forEach((sample) => {
      if (!seen.has(sample.id)) {
        seen.set(sample.id, sample);
      }
    });
    return Array.from(seen.values());
  }, [resolvedData.samples]);
  const filteredSamples = useMemo(() => {
    if (!searchQuery.trim()) {
      return normalizedSamples;
    }
    const needle = searchQuery.toLowerCase();
    return normalizedSamples.filter((sample) => {
      const candidateFields = [
        sample.haplogroup,
        sample.haplogroupRoot ?? "",
        sample.region ?? "",
        sample.participant ?? "",
        sample.paternalAncestor ?? "",
        sample.projectCode ?? ""
      ];
      return candidateFields.some((field) => field.toLowerCase().includes(needle));
    });
  }, [normalizedSamples, searchQuery]);
  const totalPages = Math.max(1, Math.ceil(filteredSamples.length / pageSize));
  const paginatedSamples = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSamples.slice(start, start + pageSize);
  }, [filteredSamples, currentPage, pageSize]);
  const startIndex = filteredSamples.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex =
    filteredSamples.length === 0 ? 0 : Math.min(filteredSamples.length, currentPage * pageSize);

  const flag = useMemo(
    () => GROUP_LOOKUP[selectedGroup]?.flag ?? "/assets/flags/chechnya.png",
    [selectedGroup]
  );

  const markerMatrix = useMemo(() => computeMarkerMatrix(resolvedData), [resolvedData]);

  const statsSeries = useMemo(() => toStatsSeries(resolvedStats), [resolvedStats]);
  const refreshCountdownDisplay = Math.max(refreshCountdown ?? 60, 0);

  const handleGroupChange = useCallback(
    (value?: string) => {
      if (!value) {
        return;
      }
      setSelectedGroup(value as GroupSlug);
      setStatusMessage(null);
    },
    [setSelectedGroup]
  );

  const triggerRefresh = useCallback(async () => {
    setRefreshing(true);
    setRefreshCountdown(60);
    setStatusMessage(null);
    try {
      const response = await fetch("/api/genetic/refresh", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ group: selectedGroup })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error?.error ?? "Failed to refresh data");
      }

      const payload = await response.json();
      setStatusMessage(
        `Refresh complete: ${payload.sampleCount ?? payload.totalSampleCount ?? 0} samples processed`
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Refresh failed");
    } finally {
      setRefreshing(false);
      setRefreshCountdown(null);
    }
  }, [selectedGroup]);

  const distributionCopy =
    statsSeries.length > 0
      ? `Top haplogroup: ${statsSeries[0]?.name} (${statsSeries[0]?.value}%)`
      : "Haplogroup distribution unavailable.";

  useEffect(() => {
    if (!refreshing) {
      return;
    }

    const interval = window.setInterval(() => {
      setRefreshCountdown((prev) => {
        if (prev === null) {
          return prev;
        }
        if (prev <= 0) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [refreshing]);

  useEffect(() => {
    setSearchDraft("");
    setSearchQuery("");
    setCurrentPage(1);
  }, [selectedGroup]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [filteredSamples.length, pageSize, totalPages]);

  return (
    <div className="flex flex-1 flex-col space-y-6">
      <Flex justifyContent="between" alignItems="center">
        <Flex alignItems="center" className="space-x-3">
          <Image
            src={flag}
            alt={`${selectedGroup} flag`}
            width={40}
            height={28}
            className="rounded border border-slate-200 dark:border-slate-700"
          />
          <div>
            <Metric>{GROUP_LOOKUP[selectedGroup]?.title ?? "Group"}</Metric>
            <Text className="text-slate-500 dark:text-slate-400">
              {GROUP_LOOKUP[selectedGroup]?.subtitle}
            </Text>
          </div>
        </Flex>
        <div className="flex items-center space-x-3">
          <Select value={selectedGroup} onValueChange={handleGroupChange} className="w-48">
            {GROUPS.map((group) => (
              <SelectItem key={group.slug} value={group.slug}>
                {group.title}
              </SelectItem>
            ))}
          </Select>
          <button
            type="button"
            onClick={triggerRefresh}
            disabled={refreshing}
            className={clsx(
              "inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow transition focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1",
              refreshing && "opacity-80"
            )}
          >
            {refreshing ? (
              <span className="flex items-center gap-3">
                <span className="relative inline-flex h-9 w-9 items-center justify-center">
                  <span className="absolute h-full w-full rounded-full border-2 border-white/40 border-t-white/90 opacity-90 animate-spin dark:border-slate-200/40 dark:border-t-slate-50" />
                  <span className="text-sm font-semibold">{String(refreshCountdownDisplay).padStart(2, "0")}</span>
                </span>
                <span>Refreshing…</span>
              </span>
            ) : (
              "Refresh"
            )}
          </button>
        </div>
      </Flex>

      {statusMessage && (
        <Card>
          <Text>{statusMessage}</Text>
        </Card>
      )}

      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-blue-50/60 to-slate-100 p-6 shadow-xl shadow-slate-200/60 dark:border-slate-800/70 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
        <div className="absolute -left-32 top-6 h-72 w-72 rounded-full bg-sky-200/60 blur-3xl dark:bg-sky-500/20" />
        <div className="absolute -bottom-32 right-[-120px] h-96 w-96 rounded-full bg-indigo-200/50 blur-3xl dark:bg-indigo-500/20" />
        <div className="relative grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur dark:border-slate-800/70 dark:bg-slate-900/70">
            <Title className="text-slate-900 dark:text-white">Haplogroup Distribution</Title>
            <Text className="text-slate-600 dark:text-slate-300">{distributionCopy}</Text>
            <DonutChart
              className="mt-6"
              data={statsSeries}
              index="name"
              category="value"
              valueFormatter={(number: number) => `${number}%`}
              colors={["blue", "cyan", "violet", "indigo", "emerald", "rose"]}
              noDataText="No haplogroup data available."
            />
          </div>
          <div className="rounded-2xl border border-white/70 bg-white/80 p-6 shadow-lg backdrop-blur dark:border-slate-800/70 dark:bg-slate-900/70">
            <Title className="text-slate-900 dark:text-white">Frequency Highlights</Title>
            <Text className="text-slate-600 dark:text-slate-300">
              Leading haplogroups by representation.
            </Text>
            <div className="mt-6">
              <BarList
                className="text-slate-800 dark:text-slate-100"
                data={statsSeries.map((item) => ({
                  name: item.name,
                  value: item.value
                }))}
                valueFormatter={(value: number) => `${value}%`}
              />
            </div>
          </div>
        </div>
      </div>

      <Grid numItemsMd={2} className="gap-6">
        <Card className="col-span-1">
          <Title>STR Marker Trends</Title>
          <Text>
            Averaged marker values across {resolvedData.sampleSize} samples. Darker cells indicate
            higher averages relative to that marker&apos;s observed range.
          </Text>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {markerMatrix.length === 0 && <Text>No marker data available.</Text>}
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
              };
              return (
                <div
                  key={marker.marker}
                  className="rounded-xl border border-[color:var(--marker-border-light)] bg-[image:var(--marker-bg-light)] p-3 text-sm shadow-sm transition dark:border-[color:var(--marker-border-dark)] dark:bg-[image:var(--marker-bg-dark)]"
                  style={markerStyle}
                >
                  <Text className="font-semibold text-slate-900 dark:text-slate-100">
                    {marker.marker}
                  </Text>
                  <Text className="text-xs text-slate-600 dark:text-slate-200">
                    Avg {marker.average.toFixed(1)}
                  </Text>
                  <BadgeDelta
                    className="mt-2 border border-white/60 bg-white/55 text-slate-700 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/55 dark:text-slate-100"
                    deltaType={marker.average > (marker.min + marker.max) / 2 ? "increase" : "decrease"}
                    size="xs"
                  >
                    Range {marker.min.toFixed(0)}-{marker.max.toFixed(0)}
                  </BadgeDelta>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="col-span-1">
          <Title>Project Snapshot</Title>
          <Flex className="mt-4">
            <div>
              <Metric>{resolvedData.sampleSize}</Metric>
              <Text>Samples indexed</Text>
            </div>
            <div>
              <BadgeDelta deltaType="moderateIncrease">Updated {resolvedData.timestamp}</BadgeDelta>
            </div>
          </Flex>
          <Text className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Source:{" "}
            <a
              className="text-blue-600 underline dark:text-blue-400"
              href={GROUP_LOOKUP[selectedGroup]?.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              FamilyTreeDNA public project
            </a>
          </Text>
        </Card>
      </Grid>

      <Card>
        <Title>Individual Samples</Title>
        <Text>
          Participant-level records provide haplogroup classification and regional context. Columns
          adapt to available source data.
        </Text>
        <form
          className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center"
          onSubmit={(event) => {
            event.preventDefault();
            setSearchQuery(searchDraft.trim());
            setCurrentPage(1);
          }}
        >
          <TextInput
            value={searchDraft}
            onValueChange={setSearchDraft}
            placeholder="Search by participant, ancestor, haplogroup, or region"
            className="w-full sm:flex-1"
          />
          <div className="flex items-center gap-2">
            <Button type="submit">Search</Button>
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
                Clear
              </Button>
            )}
          </div>
        </form>
        <Flex className="mt-4 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Text className="text-sm text-slate-600 dark:text-slate-300">
            {filteredSamples.length === 0
              ? "No samples to display."
              : `Showing ${startIndex}-${endIndex} of ${filteredSamples.length}`}
          </Text>
          <div className="flex flex-wrap items-center gap-2">
            <Select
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
                  {option} / page
                </SelectItem>
              ))}
            </Select>
            <Button
              type="button"
              variant="secondary"
              disabled={currentPage === 1 || filteredSamples.length === 0}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={currentPage >= totalPages || filteredSamples.length === 0}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
            >
              Next
            </Button>
          </div>
        </Flex>
        <div className="mt-6 overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>ID</TableHeaderCell>
                <TableHeaderCell>Participant</TableHeaderCell>
                <TableHeaderCell>Paternal Ancestor</TableHeaderCell>
                <TableHeaderCell>Haplogroup</TableHeaderCell>
                <TableHeaderCell>Haplo Genre</TableHeaderCell>
                <TableHeaderCell>Region</TableHeaderCell>
                <TableHeaderCell>Last Updated</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedSamples.map((sample) => (
                <TableRow key={sample.id}>
                  <TableCell>{sample.projectCode}</TableCell>
                  <TableCell>{sample.participant ?? "Hidden"}</TableCell>
                  <TableCell>{sample.paternalAncestor ?? "—"}</TableCell>
                  <TableCell>{sample.haplogroup}</TableCell>
                  <TableCell>{sample.haplogroupRoot ?? "—"}</TableCell>
                  <TableCell>{sample.region ?? "—"}</TableCell>
                  <TableCell>
                    {new Intl.DateTimeFormat("en", {
                      year: "numeric",
                      month: "short",
                      day: "numeric"
                    }).format(new Date(sample.updatedAt))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filteredSamples.length === 0 && (
            <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {searchQuery
                ? "No samples match your search."
                : "No samples available for this group yet. Trigger a refresh to populate the dataset."}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
