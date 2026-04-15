"use client";

import { useState } from "react";
import { authAPI, accountsAPI } from "@/lib/api";
import { useAuthStore } from "@/lib/store";

export function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", email: "", nickname: "", password_confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setTokens, setUser } = useAuthStore();

  const handleLogin = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await authAPI.login(form.username, form.password);
      setTokens(data.access, data.refresh);
      const profile = await accountsAPI.getMyProfile();
      setUser(profile.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "로그인에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setLoading(true);
    setError("");
    try {
      await authAPI.register({
        email: form.email,
        username: form.username,
        nickname: form.nickname,
        password: form.password,
        password_confirm: form.password_confirm,
      });
      // Auto-login after register
      const { data } = await authAPI.login(form.username, form.password);
      setTokens(data.access, data.refresh);
      const profile = await accountsAPI.getMyProfile();
      setUser(profile.data);
    } catch (err: any) {
      const msg = err.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) || "가입에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muma-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-muma-accent to-muma-pink mx-auto flex items-center justify-center text-white text-2xl font-bold mb-4 shadow-lg shadow-muma-accent/20">
            ♪
          </div>
          <h1 className="text-2xl font-bold text-muma-text-primary">MUMA Play</h1>
          <p className="text-sm text-muma-text-muted mt-1">음악 감상 · 소셜 플랫폼</p>
        </div>

        {/* Form */}
        <div className="bg-muma-card rounded-2xl border border-muma-border p-6">
          <h2 className="text-base font-semibold text-muma-text-primary mb-4">
            {isRegister ? "회원가입" : "로그인"}
          </h2>

          <div className="flex flex-col gap-3">
            {isRegister && (
              <>
                <input
                  placeholder="이메일"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="px-4 py-2.5 rounded-xl border border-muma-border bg-muma-input text-muma-text-primary text-sm outline-none focus:border-muma-accent/30 placeholder:text-muma-text-muted"
                />
                <input
                  placeholder="닉네임"
                  value={form.nickname}
                  onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                  className="px-4 py-2.5 rounded-xl border border-muma-border bg-muma-input text-muma-text-primary text-sm outline-none focus:border-muma-accent/30 placeholder:text-muma-text-muted"
                />
              </>
            )}
            <input
              placeholder="아이디"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="px-4 py-2.5 rounded-xl border border-muma-border bg-muma-input text-muma-text-primary text-sm outline-none focus:border-muma-accent/30 placeholder:text-muma-text-muted"
            />
            <input
              placeholder="비밀번호"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && !isRegister && handleLogin()}
              className="px-4 py-2.5 rounded-xl border border-muma-border bg-muma-input text-muma-text-primary text-sm outline-none focus:border-muma-accent/30 placeholder:text-muma-text-muted"
            />
            {isRegister && (
              <input
                placeholder="비밀번호 확인"
                type="password"
                value={form.password_confirm}
                onChange={(e) => setForm({ ...form, password_confirm: e.target.value })}
                className="px-4 py-2.5 rounded-xl border border-muma-border bg-muma-input text-muma-text-primary text-sm outline-none focus:border-muma-accent/30 placeholder:text-muma-text-muted"
              />
            )}
          </div>

          {error && <p className="text-xs text-muma-coral mt-3">{error}</p>}

          <button
            onClick={isRegister ? handleRegister : handleLogin}
            disabled={loading}
            className="w-full mt-4 py-2.5 rounded-xl bg-muma-accent text-white font-semibold text-sm hover:bg-muma-accent/80 transition-colors disabled:opacity-50"
          >
            {loading ? "처리 중..." : isRegister ? "가입하기" : "로그인"}
          </button>

          <p className="text-center text-xs text-muma-text-muted mt-4">
            {isRegister ? "이미 계정이 있나요?" : "계정이 없으신가요?"}{" "}
            <button onClick={() => { setIsRegister(!isRegister); setError(""); }}
              className="text-muma-accent hover:underline font-medium">
              {isRegister ? "로그인" : "회원가입"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
