import { useCreateReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/language-context";
import { MessageSquareWarning, CheckCircle, Camera, X, ImagePlus, Upload } from "lucide-react";
import { useState, useRef } from "react";
import { useAuth } from "@/contexts/auth-context";

const DISTRICTS = [
  "Qendra/Center", "Dardania", "Arberia/Dragodan", "Bregu i Diellit",
  "Kalabria", "Matiqan", "Tophane", "Lakrishte", "Fushe Kosove", "Gracanice"
];

const reportSchema = z.object({
  reporterName: z.string().optional(),
  street: z.string().min(2),
  district: z.string().min(1),
  description: z.string().min(10),
  severity: z.enum(["low", "medium", "high"]),
  lat: z.number().default(42.6629),
  lng: z.number().default(21.1655),
  photoUrl: z.string().optional().nullable(),
});

type ReportForm = z.infer<typeof reportSchema>;

export default function ReportPage() {
  const createReport = useCreateReport();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ReportForm>({
    resolver: zodResolver(reportSchema.extend({
      street: z.string().min(2, t.report.streetRequired),
      district: z.string().min(1, t.report.districtRequired),
      description: z.string().min(10, t.report.descriptionRequired),
    })),
    defaultValues: {
      reporterName: user?.displayName || "",
      street: "",
      district: "",
      description: "",
      severity: "medium",
      lat: 42.6629,
      lng: 21.1655,
      photoUrl: null,
    },
  });

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      setPhotoPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await fetch("/api/upload/photo", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (res.ok) {
        const { url } = await res.json();
        form.setValue("photoUrl", url);
      } else {
        toast({ title: t.report.photoUploadFailed, variant: "destructive" });
        setPhotoPreview(null);
      }
    } catch {
      toast({ title: t.report.photoUploadFailed, variant: "destructive" });
      setPhotoPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = () => {
    setPhotoPreview(null);
    form.setValue("photoUrl", null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSubmit = (data: ReportForm) => {
    createReport.mutate({ data: {
      ...data,
      reporterName: data.reporterName || null,
      photoUrl: data.photoUrl || null,
    }}, {
      onSuccess: () => {
        setSubmitted(true);
        toast({ title: t.report.successTitle, description: t.report.successMessage });
      },
      onError: () => {
        toast({ title: t.report.submissionFailed, variant: "destructive" });
      }
    });
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto">
        <Card className="border-green-500/20 bg-gradient-to-b from-green-500/5 to-card" data-testid="card-report-success">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mb-6 ring-4 ring-green-500/20">
              <CheckCircle className="h-10 w-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">{t.report.successTitle}</h2>
            <p className="text-muted-foreground text-sm max-w-xs leading-relaxed">{t.report.successMessage}</p>
            <Button
              className="mt-8 gap-2"
              variant="outline"
              onClick={() => { setSubmitted(false); form.reset(); setPhotoPreview(null); }}
              data-testid="button-new-report"
            >
              {t.report.submitAnother}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-md shadow-orange-500/20">
            <MessageSquareWarning className="h-5 w-5 text-white" />
          </div>
          {t.report.title}
        </h1>
        <p className="text-muted-foreground text-sm mt-2">{t.report.subtitle}</p>
      </div>

      <Card className="shadow-md border-border/60" data-testid="card-report-form">
        <CardHeader className="pb-4 border-b border-border/40">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquareWarning className="h-4 w-4 text-amber-500" />
            {t.report.formTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="reporterName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">{t.report.yourName}</FormLabel>
                    <FormControl>
                      <Input placeholder={t.report.namePlaceholder} data-testid="input-reporter-name" className="h-10" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="street"
                  render={({ field }) => (
                    <FormItem className="col-span-2 sm:col-span-1">
                      <FormLabel className="text-sm font-medium">{t.report.streetLocation}</FormLabel>
                      <FormControl>
                        <Input placeholder={t.report.streetPlaceholder} data-testid="input-street" className="h-10" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="district"
                  render={({ field }) => (
                    <FormItem className="col-span-2 sm:col-span-1">
                      <FormLabel className="text-sm font-medium">{t.report.district}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-district" className="h-10">
                            <SelectValue placeholder={t.report.selectDistrict} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DISTRICTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="severity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">{t.report.severity}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-severity" className="h-10">
                          <SelectValue placeholder={t.report.severityPlaceholder} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-green-500" />
                            {t.report.severityLow}
                          </div>
                        </SelectItem>
                        <SelectItem value="medium">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-yellow-500" />
                            {t.report.severityMedium}
                          </div>
                        </SelectItem>
                        <SelectItem value="high">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-red-500" />
                            {t.report.severityHigh}
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">{t.report.description}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t.report.descriptionPlaceholder}
                        rows={4}
                        data-testid="textarea-description"
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Photo upload */}
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.report.addPhoto}</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handlePhotoChange}
                  data-testid="input-photo"
                />
                {photoPreview ? (
                  <div className="relative rounded-xl overflow-hidden border border-border/60 bg-muted/30">
                    <img src={photoPreview} alt={t.report.photoHint} className="w-full h-48 object-cover" />
                    {uploading && (
                      <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Upload className="h-4 w-4 animate-bounce" />
                          {t.report.uploading}
                        </div>
                      </div>
                    )}
                    <div className="absolute top-2 right-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-background/80 backdrop-blur-sm text-foreground text-xs px-2.5 py-1.5 rounded-lg border border-border/60 hover:bg-background transition-colors flex items-center gap-1"
                      >
                        <Camera className="h-3 w-3" />
                        {t.report.changePhoto}
                      </button>
                      <button
                        type="button"
                        onClick={removePhoto}
                        className="bg-background/80 backdrop-blur-sm text-destructive text-xs px-2.5 py-1.5 rounded-lg border border-destructive/30 hover:bg-destructive/10 transition-colors flex items-center gap-1"
                      >
                        <X className="h-3 w-3" />
                        {t.report.removePhoto}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 rounded-xl border-2 border-dashed border-border/60 hover:border-primary/40 hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground group"
                    data-testid="button-add-photo"
                  >
                    <div className="w-10 h-10 rounded-full bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium">{t.report.photoHint}</span>
                    <span className="text-xs opacity-60">{t.report.photoFileHint}</span>
                  </button>
                )}
              </div>

              <Button
                type="submit"
                className="w-full h-11 text-sm font-semibold gap-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white border-0 shadow-md shadow-orange-500/20"
                disabled={createReport.isPending || uploading}
                data-testid="button-submit-report"
              >
                <MessageSquareWarning className="h-4 w-4" />
                {createReport.isPending ? t.report.submitting : t.report.submit}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
