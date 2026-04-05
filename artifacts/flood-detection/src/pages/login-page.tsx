import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Droplets, ShieldAlert, Eye, EyeOff, Globe, Mail, Lock } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (!result.ok) {
      toast({
        title: result.error?.includes("Invalid") ? t.auth.invalidCredentials : t.auth.loginFailed,
        variant: "destructive",
      });
    }
  };

  const fillDemo = (role: "citizen" | "authority") => {
    setEmail(role === "citizen" ? "citizen@flood.prishtina.ks" : "authority@flood.prishtina.ks");
    setPassword(role === "citizen" ? "citizen123" : "authority123");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-3xl" />
        {Array.from({ length: 18 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-px bg-gradient-to-b from-cyan-400/20 to-transparent"
            style={{ left: `${5 + i * 5.5}%`, top: "-10%", height: `${35 + (i % 4) * 10}%` }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md px-4 space-y-6">
        {/* Brand */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/30">
            <Droplets className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">{t.appName}</h1>
            <p className="text-blue-300/80 text-sm mt-1">{t.auth.loginSubtitle}</p>
          </div>
        </div>

        {/* Card */}
        <Card className="border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-cyan-400" />
                <span className="font-semibold text-white">{t.auth.loginTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setLanguage(language === "sq" ? "en" : "sq")}
                className="flex items-center gap-1.5 text-xs text-blue-300 hover:text-white transition-colors px-2 py-1 rounded-md hover:bg-white/10"
              >
                <Globe className="h-3.5 w-3.5" />
                {language === "sq" ? "English" : "Shqip"}
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label className="text-blue-200 text-sm">{t.auth.email}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="pl-9 bg-white/10 border-white/20 text-white placeholder:text-blue-300/50 focus:border-cyan-400"
                    placeholder={t.auth.emailPlaceholder}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-blue-200 text-sm">{t.auth.password}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="pl-9 pr-9 bg-white/10 border-white/20 text-white placeholder:text-blue-300/50 focus:border-cyan-400"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold shadow-lg shadow-cyan-500/25 border-0"
                disabled={loading}
              >
                {loading ? t.auth.loggingIn : t.auth.loginButton}
              </Button>
            </form>

            {/* Register link */}
            <div className="text-center pt-1">
              <span className="text-xs text-blue-300/70">{t.auth.noAccount} </span>
              <button
                type="button"
                onClick={() => setMode("register")}
                className="text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
              >
                {t.auth.registerLink}
              </button>
            </div>

            {/* Demo accounts */}
            <div className="pt-2 border-t border-white/10">
              <p className="text-xs text-blue-300/70 mb-2 text-center">{t.auth.demoAccounts}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo("citizen")}
                  className="text-left rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 p-2.5 transition-colors"
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-2 h-2 rounded-full bg-green-400" />
                    <span className="text-xs font-medium text-white">{t.auth.citizenRole}</span>
                  </div>
                  <p className="text-xs text-blue-300/70">citizen@flood.prishtina.ks</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("authority")}
                  className="text-left rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 p-2.5 transition-colors"
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-2 h-2 rounded-full bg-orange-400" />
                    <span className="text-xs font-medium text-white">{t.auth.authorityRole}</span>
                  </div>
                  <p className="text-xs text-blue-300/70">authority@flood.prishtina.ks</p>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-blue-400/50">Komuna e Prishtinës · Sistemi i Menaxhimit të Përmbytjeve</p>
      </div>

      {/* Registration modal overlay */}
      {mode === "register" && (
        <RegisterModal onClose={() => setMode("login")} />
      )}
    </div>
  );
}

function RegisterModal({ onClose }: { onClose: () => void }) {
  const { register } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError(t.auth.passwordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.auth.passwordMismatch);
      return;
    }

    setLoading(true);
    const result = await register({ email, displayName, password, accessCode: accessCode || undefined });
    setLoading(false);

    if (result.ok) {
      onClose();
    } else {
      setError(
        result.error?.includes("already") ? t.auth.emailTaken : t.auth.registrationFailed
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <Card className="w-full max-w-md border-white/10 bg-slate-900/95 shadow-2xl">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-cyan-400" />
              <span className="font-semibold text-white">{t.auth.registerTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage(language === "sq" ? "en" : "sq")}
                className="text-xs text-blue-300 hover:text-white flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10"
              >
                <Globe className="h-3.5 w-3.5" />
                {language === "sq" ? "English" : "Shqip"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-blue-300/70 hover:text-white text-lg leading-none px-2"
              >
                ×
              </button>
            </div>
          </div>
          <p className="text-xs text-blue-300/60 mt-1">{t.auth.registerSubtitle}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-blue-200 text-sm">{t.auth.fullName}</Label>
              <Input
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-blue-300/50 focus:border-cyan-400"
                placeholder={t.auth.fullNamePlaceholder}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-blue-200 text-sm">{t.auth.email}</Label>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-blue-300/50 focus:border-cyan-400"
                placeholder={t.auth.emailPlaceholder}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-blue-200 text-sm">{t.auth.password}</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="pr-8 bg-white/10 border-white/20 text-white placeholder:text-blue-300/50 focus:border-cyan-400"
                    placeholder="••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-blue-200 text-sm">{t.auth.confirmPassword}</Label>
                <Input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-blue-300/50 focus:border-cyan-400"
                  placeholder="••••••"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-blue-200 text-sm">{t.auth.accessCode}</Label>
              <Input
                value={accessCode}
                onChange={e => setAccessCode(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-blue-300/50 focus:border-cyan-400"
                placeholder={t.auth.accessCodeHint}
              />
              <p className="text-xs text-blue-300/50">{t.auth.accessCodeHint}</p>
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="flex-1 border-white/20 text-blue-300 hover:bg-white/10 hover:text-white bg-transparent"
                onClick={onClose}
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold border-0"
                disabled={loading}
              >
                {loading ? t.auth.registering : t.auth.registerButton}
              </Button>
            </div>

            <p className="text-center text-xs text-blue-300/50 pt-1">
              {t.auth.haveAccount}{" "}
              <button type="button" onClick={onClose} className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                {t.auth.loginLink}
              </button>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
