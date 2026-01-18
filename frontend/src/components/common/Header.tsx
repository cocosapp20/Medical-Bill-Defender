'use client';

import Link from 'next/link';
import Image from 'next/image';
import { LogIn, UserCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export function Header() {
  const { isAuthenticated, user } = useAuth();

  return (
    <header className="flex justify-between items-center mb-16">
      <Link href="/" className="flex items-center gap-3 group">
        <div className="w-10 h-10 relative group-hover:scale-110 transition-transform">
          <Image
            src="/logo.svg"
            alt="Medical Bill Defender"
            width={40}
            height={40}
            className="drop-shadow-lg"
          />
        </div>
        <h1 className="text-xl font-bold tracking-tight">
          <span className="text-white">Medical Bill </span><span className="text-cyan-400">Defender</span>
        </h1>
      </Link>
      <nav className="flex items-center gap-6 text-sm text-slate-400 font-medium">
        <Link href="/about" className="hover:text-white transition">
          About
        </Link>
        <Link href="/how-it-works" className="hover:text-white transition">
          How It Works
        </Link>
        {isAuthenticated ? (
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition"
          >
            <UserCircle className="w-4 h-4" />
            {user?.name?.split(' ')[0] || 'Dashboard'}
          </Link>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </Link>
        )}
      </nav>
    </header>
  );
}
