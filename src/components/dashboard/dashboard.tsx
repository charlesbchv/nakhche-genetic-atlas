"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import {
  BadgeDelta,
  BarList,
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
  Title,
  DonutChart
} from "@tremor/react";
import Image from "next/image";
import { GROUP_LOOKUP, GROUPS, type GroupSlug } from "@/lib/groups";
import { clsx } from "clsx";
import type { GroupResponse, StatsResponse } from "@/types/genetics";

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

export const Dashboard = ({ initialGroup, initialData, initialStats }: DashboardProps) => {
  const [selectedGroup, setSelectedGroup] = useState<GroupSlug>(initialGroup);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [refreshCountdown, setRefreshCountdown] = useState<number | null>(null);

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

      <Grid numItemsMd={2} className="gap-6">
        <Card className="col-span-1">
          <Title>Haplogroup Distribution</Title>
          <Text>{distributionCopy}</Text>
          <DonutChart
            className="mt-6"
            data={statsSeries}
            index="name"
            category="value"
            valueFormatter={(number: number) => `${number}%`}
            colors={["blue", "cyan", "violet", "indigo", "emerald", "rose"]}
            noDataText="No haplogroup data available."
          />
        </Card>

        <Card className="col-span-1">
          <Title>Frequency Highlights</Title>
          <Text>Leading haplogroups by representation.</Text>
          <div className="mt-6">
            <BarList
              data={statsSeries.map((item) => ({
                name: item.name,
                value: item.value
              }))}
              valueFormatter={(value: number) => `${value}%`}
            />
          </div>
        </Card>
      </Grid>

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
              const background = `rgba(37, 99, 235, ${Math.max(0.15, intensity)})`;
              return (
                <div
                  key={marker.marker}
                  className="rounded-lg border border-slate-200 p-3 text-sm shadow-sm dark:border-slate-800"
                  style={{ background }}
                >
                  <Text className="font-semibold text-slate-900 dark:text-slate-100">
                    {marker.marker}
                  </Text>
                  <Text className="text-xs text-slate-600 dark:text-slate-300">
                    Avg {marker.average.toFixed(1)}
                  </Text>
                  <BadgeDelta
                    className="mt-2"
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
        <div className="mt-6 overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>ID</TableHeaderCell>
                <TableHeaderCell>Participant</TableHeaderCell>
                <TableHeaderCell>Haplogroup</TableHeaderCell>
                <TableHeaderCell>Region</TableHeaderCell>
                <TableHeaderCell>Last Updated</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {resolvedData.samples.map((sample) => (
                <TableRow key={sample.id}>
                  <TableCell>{sample.projectCode}</TableCell>
                  <TableCell>{sample.participant ?? "Hidden"}</TableCell>
                  <TableCell>{sample.haplogroup}</TableCell>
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
          {resolvedData.samples.length === 0 && (
            <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No samples available for this group yet. Trigger a refresh to populate the dataset.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
