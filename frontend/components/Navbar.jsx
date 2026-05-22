"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { getUser, clearAuth } from "@/lib/auth";
import { useEffect, useState } from "react";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(getUser());
  }, [pathname]);

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  return (
    <nav className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-md">
      <Link href="/dashboard" className="flex items-center gap-2">
        <span className="text-xl" style={{ fontFamily: "'Instrument Serif', serif" }}>
          📄 PlagCheck
        </span>
      </Link>

      <div className="flex items-center gap-4 text-sm">
        {user ? (
          <>
            <span className="text-slate-300">{user.email}</span>
            <span className="bg-indigo-600 text-white text-xs px-2.5 py-1 rounded-full font-medium">
              {user.role}
            </span>
            <Link href="/check" className="btn-primary text-sm py-1.5 px-4">
              New Check
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-slate-300 hover:text-white transition-colors"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="text-slate-300 hover:text-white transition-colors">
              Login
            </Link>
            <Link href="/register" className="btn-primary text-sm py-1.5 px-4">
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
