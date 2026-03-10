"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";

type ParkingSession = {
  id: string;
  lpn: string;
  startTime: string;
  endTime: string;
  locationName: string;
  isValid: boolean | null;
  checkedAt: string | null;
};

type ParkingValidation = {
  id: string;
  lpn: string;
  startTime: string;
  endTime: string;
  locationName: string;
};

const statusBadge = (isValid: boolean | null) => {
  if (isValid === true) {
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Valid
      </Badge>
    );
  }

  if (isValid === false) {
    return (
      <Badge variant="destructive" className="gap-1">
        <XCircle className="h-3 w-3" />
        Invalid
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className="gap-1">
      <Clock className="h-3 w-3" />
      Not Checked
    </Badge>
  );
};

export default function SessionsValidationsPage() {
  const [sessions, setSessions] = useState<ParkingSession[]>([]);
  const [validations, setValidations] = useState<ParkingValidation[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isLoadingValidations, setIsLoadingValidations] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set());
  const [isBulkChecking, setIsBulkChecking] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [checkError, setCheckError] = useState<string | null>(null);

  const fetchSessions = async () => {
    setIsLoadingSessions(true);
    try {
      const response = await fetch("/api/parking-sessions?limit=50&page=1");
      const data = await response.json();
      if (Array.isArray(data)) {
        setSessions(data);
      } else {
        setSessions(data.items ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch sessions:", error);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  const fetchValidations = async () => {
    setIsLoadingValidations(true);
    try {
      const response = await fetch("/api/parking-validations?limit=50&page=1");
      const data = await response.json();
      setValidations(data);
    } catch (error) {
      console.error("Failed to fetch validations:", error);
    } finally {
      setIsLoadingValidations(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    fetchValidations();
  }, []);

  const filteredSessions = useMemo(() => {
    if (!searchTerm) return sessions;
    const term = searchTerm.toLowerCase();
    return sessions.filter((session) =>
      session.lpn.toLowerCase().includes(term),
    );
  }, [sessions, searchTerm]);

  const handleSelectAll = (checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) {
      filteredSessions.forEach((session) => next.add(session.id));
    } else {
      filteredSessions.forEach((session) => next.delete(session.id));
    }
    setSelectedIds(next);
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    setSelectedIds(next);
  };

  const handleCheckSession = async (
    id: string,
    options?: { refresh?: boolean },
  ) => {
    setCheckingIds((prev) => new Set(prev).add(id));
    console.log("Checking session with ID:", id);
    try {
      const response = await fetch(`/api/parking-sessions/${id}/check`, {
        method: "POST",
      });

      if (!response.ok) {
        const result = await response.json();
        const message = result?.error?.message ?? "Unable to enqueue check";
        setCheckError(message);
        return;
      }

      setCheckError(null);
      if (options?.refresh !== false) {
        await fetchSessions();
      }
    } catch (error) {
      console.error("Failed to check session:", error);
    } finally {
      setCheckingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleBulkCheck = async () => {
    if (selectedIds.size === 0) return;

    setIsBulkChecking(true);
    try {
      for (const id of selectedIds) {
        await handleCheckSession(id, { refresh: false });
      }
      await fetchSessions();
      setSelectedIds(new Set());
    } catch (error) {
      console.error("Failed to bulk check sessions:", error);
    } finally {
      setIsBulkChecking(false);
    }
  };

  const allSelected =
    filteredSessions.length > 0 &&
    filteredSessions.every((session) => selectedIds.has(session.id));

  const locationName =
    sessions[0]?.locationName || validations[0]?.locationName || "";

  return (
    <main className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Home
        </Link>
      </div>

      <div className="flex flex-col gap-2 mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Sessions &amp; Validations
        </h1>
        <p className="text-gray-600">
          Review parking sessions and the validations recorded at the same
          location.
        </p>
        {locationName && (
          <p className="text-sm text-gray-500">Location: {locationName}</p>
        )}
        {checkError && (
          <p className="text-sm text-red-600">Check failed: {checkError}</p>
        )}
      </div>

      <Card className="mb-8">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-lg">Parking Sessions</CardTitle>
              <p className="text-sm text-gray-500">
                Users are reporting that bulk checks feel slow.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by LPN"
                  className="pl-9 w-[220px]"
                />
              </div>
              <Button variant="outline" size="icon" onClick={fetchSessions}>
                <RefreshCw className="h-4 w-4" />
              </Button>
              <Button
                onClick={handleBulkCheck}
                disabled={isBulkChecking || selectedIds.size === 0}
              >
                {isBulkChecking ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : null}
                {isBulkChecking
                  ? "Checking..."
                  : `Bulk Check (${selectedIds.size})`}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoadingSessions ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No sessions found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="pb-3 text-left">
                      <Checkbox
                        checked={allSelected}
                        onChange={(event) =>
                          handleSelectAll(event.target.checked)
                        }
                      />
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-gray-500">
                      LPN
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-gray-500">
                      Start
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-gray-500">
                      End
                    </th>
                    <th className="pb-3 text-center text-sm font-medium text-gray-500">
                      Status
                    </th>
                    <th className="pb-3 text-center text-sm font-medium text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSessions.map((session) => (
                    <tr key={session.id} className="border-b last:border-0">
                      <td className="py-3">
                        <Checkbox
                          checked={selectedIds.has(session.id)}
                          onChange={(event) =>
                            handleSelectOne(session.id, event.target.checked)
                          }
                        />
                      </td>
                      <td className="py-3 text-sm font-medium text-gray-900">
                        {session.lpn}
                      </td>
                      <td className="py-3 text-sm text-gray-600">
                        {formatDateTime(session.startTime)}
                      </td>
                      <td className="py-3 text-sm text-gray-600">
                        {formatDateTime(session.endTime)}
                      </td>
                      <td className="py-3 text-center">
                        {statusBadge(session.isValid)}
                      </td>
                      <td className="py-3 text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCheckSession(session.id)}
                          disabled={checkingIds.has(session.id)}
                        >
                          {checkingIds.has(session.id) ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : null}
                          Check Validity
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Parking Validations</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingValidations ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : validations.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No validations found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="pb-3 text-left text-sm font-medium text-gray-500">
                      LPN
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-gray-500">
                      Start
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-gray-500">
                      End
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {validations.map((validation) => (
                    <tr key={validation.id} className="border-b last:border-0">
                      <td className="py-3 text-sm font-medium text-gray-900">
                        {validation.lpn}
                      </td>
                      <td className="py-3 text-sm text-gray-600">
                        {formatDateTime(validation.startTime)}
                      </td>
                      <td className="py-3 text-sm text-gray-600">
                        {formatDateTime(validation.endTime)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
