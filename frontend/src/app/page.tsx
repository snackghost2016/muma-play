"use client";

import { useAuthStore, useUIStore } from "@/lib/store";
import { Sidebar } from "@/components/Sidebar";
import { PlayerBar } from "@/components/shared";
import { FeedPage } from "@/components/FeedPage";
import { DMPage } from "@/components/DMPage";
import { RadioPage } from "@/components/RadioPage";
import { ExplorePage, LibraryPage, ProfilePage } from "@/components/Pages";
import { LoginPage } from "@/components/LoginPage";

function AppShell() {
  const currentPage = useUIStore((s) => s.currentPage);

  return (
    <div className="h-screen flex flex-col bg-muma-bg">
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-hidden">
          {currentPage === "home" && <FeedPage />}
          {currentPage === "explore" && <ExplorePage />}
          {currentPage === "radio" && <RadioPage />}
          {currentPage === "library" && <LibraryPage />}
          {currentPage === "dm" && <DMPage />}
          {currentPage === "profile" && <ProfilePage />}
        </main>
      </div>
      <PlayerBar />
    </div>
  );
}

export default function Page() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);

  // Zustand persist hydration check
  if (typeof window === "undefined") return null;

  return isLoggedIn() ? <AppShell /> : <LoginPage />;
}
