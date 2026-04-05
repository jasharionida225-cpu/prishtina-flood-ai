import { useState } from "react";
import { useListFloods, useCreateFlood, useUpdateFlood, getListFloodsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Droplets, Plus, CheckCircle2, MapPin, Clock } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { severityBg } from "@/lib/severity";
import { useLanguage } from "@/contexts/language-context";

const DISTRICTS = ["Qendra/Center", "Dardania", "Arberia/Dragodan", "Bregu i Diellit", "Kalabria", "Matiqan", "Tophane", "Lakrishte", "Fushe Kosove"];

const createFloodSchema = z.object({
  location: z.string().min(2),
  street: z.string().min(2),
  district: z.string().min(1),
  lat: z.number().default(42.6629),
  lng: z.number().default(21.1655),
  severity: z.enum(["low", "medium", "high", "critical"]),
  waterLevelCm: z.number().min(0),
  description: z.string().optional().nullable(),
});

type CreateFloodForm = z.infer<typeof createFloodSchema>;

export default function FloodsManagement() {
  const [statusFilter, setStatusFilter] = useState<"active" | "resolved" | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: floods, isLoading } = useListFloods({ status: statusFilter });
  const createFlood = useCreateFlood();
  const updateFlood = useUpdateFlood();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();

  const form = useForm<CreateFloodForm>({
    resolver: zodResolver(createFloodSchema),
    defaultValues: { location: "", street: "", district: "", lat: 42.6629, lng: 21.1655, severity: "medium", waterLevelCm: 10, description: "" },
  });

  const onSubmit = (data: CreateFloodForm) => {
    createFlood.mutate({ data: { ...data, description: data.description || null } }, {
      onSuccess: () => {
        toast({ title: t.floods.created });
        queryClient.invalidateQueries({ queryKey: getListFloodsQueryKey() });
        setDialogOpen(false);
        form.reset();
      },
      onError: () => toast({ title: t.floods.createError, variant: "destructive" }),
    });
  };

  const handleResolve = (id: number) => {
    updateFlood.mutate({ id, data: { status: "resolved" } }, {
      onSuccess: () => {
        toast({ title: t.floods.resolved });
        queryClient.invalidateQueries({ queryKey: getListFloodsQueryKey() });
      },
    });
  };

  const filterLabels: Record<string, string> = {
    all: t.common.all,
    active: t.common.active,
    resolved: t.common.resolved,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Droplets className="h-6 w-6 text-primary" />
            {t.floods.title}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{t.floods.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(["all", "active", "resolved"] as const).map(s => (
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
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1" data-testid="button-create-flood">
                <Plus className="h-4 w-4" />
                {t.floods.createEvent}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t.floods.createDialog}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <FormField control={form.control} name="street" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.floods.street}</FormLabel>
                        <FormControl><Input data-testid="input-flood-street" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="location" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.floods.locationName}</FormLabel>
                        <FormControl><Input data-testid="input-flood-location" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="district" render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.report.district}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger data-testid="select-flood-district"><SelectValue placeholder={t.floods.selectDistrict} /></SelectTrigger></FormControl>
                        <SelectContent>{DISTRICTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-3">
                    <FormField control={form.control} name="severity" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.common.severity}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger data-testid="select-flood-severity"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            {["low","medium","high","critical"].map(s => (
                              <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="waterLevelCm" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.floods.waterLevelCm}</FormLabel>
                        <FormControl><Input type="number" data-testid="input-flood-water-level" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.floods.description}</FormLabel>
                      <FormControl><Textarea rows={2} data-testid="textarea-flood-description" {...field} value={field.value ?? ""} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createFlood.isPending} data-testid="button-submit-flood">
                    {createFlood.isPending ? t.floods.creating : t.floods.createButton}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card data-testid="card-floods-table">
        <CardContent className="pt-4">
          {isLoading ? (
            <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : floods?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">{t.floods.noneFound}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.floods.colLocation}</TableHead>
                    <TableHead>{t.floods.colDistrict}</TableHead>
                    <TableHead>{t.floods.colSeverity}</TableHead>
                    <TableHead>{t.floods.colWaterLevel}</TableHead>
                    <TableHead>{t.floods.colStatus}</TableHead>
                    <TableHead>{t.floods.colReported}</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {floods?.map(flood => (
                    <TableRow key={flood.id} data-testid={`row-flood-${flood.id}`}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{flood.street}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3" />{flood.location}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{flood.district}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize text-xs ${severityBg(flood.severity)}`}>{flood.severity}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{flood.waterLevelCm}cm</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize text-xs ${flood.status === "active" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" : "bg-muted text-muted-foreground"}`}>
                          {flood.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(flood.reportedAt).toLocaleString("sq-AL", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </TableCell>
                      <TableCell>
                        {flood.status === "active" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs gap-1 text-green-600"
                            onClick={() => handleResolve(flood.id)}
                            disabled={updateFlood.isPending}
                            data-testid={`button-resolve-${flood.id}`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {t.floods.resolve}
                          </Button>
                        )}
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
