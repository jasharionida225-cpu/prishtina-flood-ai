import { useListReports, useUpdateReportStatus, getListReportsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, MapPin, Clock, User } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { severityBg } from "@/lib/severity";

type StatusFilter = "all" | "pending" | "reviewed" | "resolved";

export default function ReportsManagement() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const { data: reports, isLoading } = useListReports(statusFilter !== "all" ? { status: statusFilter } : undefined);
  const updateStatus = useUpdateReportStatus();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();

  const handleStatusChange = (id: number, status: "pending" | "reviewed" | "resolved") => {
    updateStatus.mutate({ id, data: { status } }, {
      onSuccess: () => {
        toast({ title: t.reports.statusUpdated });
        queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
      },
      onError: () => toast({ title: t.reports.statusError, variant: "destructive" }),
    });
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "pending":  return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "reviewed": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "resolved": return "bg-green-500/10 text-green-600 border-green-500/20";
      default:         return "bg-muted text-muted-foreground";
    }
  };

  const filterLabels: Record<StatusFilter, string> = {
    pending:  t.common.pending,
    reviewed: t.common.reviewed,
    resolved: t.common.resolved,
    all:      t.common.all,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            {t.reports.title}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{t.reports.subtitle}</p>
        </div>
        <div className="flex gap-2">
          {(["pending", "reviewed", "resolved", "all"] as const).map(s => (
            <Button
              key={s}
              variant={statusFilter === s ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(s)}
              data-testid={`button-filter-${s}`}
            >
              {filterLabels[s]}
            </Button>
          ))}
        </div>
      </div>

      <Card data-testid="card-reports-table">
        <CardContent className="pt-4">
          {isLoading ? (
            <div className="space-y-2">{[1,2,3,4].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : reports?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">{t.reports.noneFound}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.reports.colReporter}</TableHead>
                    <TableHead>{t.reports.colLocation}</TableHead>
                    <TableHead>{t.reports.colDescription}</TableHead>
                    <TableHead>{t.reports.colSeverity}</TableHead>
                    <TableHead>{t.reports.colStatus}</TableHead>
                    <TableHead>{t.reports.colSubmitted}</TableHead>
                    <TableHead>{t.reports.colAction}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports?.map(report => (
                    <TableRow key={report.id} data-testid={`row-report-${report.id}`}>
                      <TableCell>
                        <span className="flex items-center gap-1 text-sm">
                          <User className="h-3 w-3 text-muted-foreground" />
                          {report.reporterName ?? t.reports.anonymous}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm font-medium">{report.street}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3" />{report.district}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <p className="text-sm truncate">{report.description}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize text-xs ${severityBg(report.severity)}`}>
                          {report.severity}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize text-xs ${statusBadge(report.status)}`}>
                          {report.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(report.createdAt).toLocaleDateString("sq-AL", { month: "short", day: "2-digit" })}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={report.status}
                          onValueChange={(v) => handleStatusChange(report.id, v as "pending" | "reviewed" | "resolved")}
                        >
                          <SelectTrigger className="h-7 text-xs w-32" data-testid={`select-report-status-${report.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">{t.reports.statusPending}</SelectItem>
                            <SelectItem value="reviewed">{t.reports.statusReviewed}</SelectItem>
                            <SelectItem value="resolved">{t.reports.statusResolved}</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
