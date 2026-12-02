"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  BarChart3,
  Bell,
  Settings,
  Tags,
  Boxes,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Camera,
  Trash2,
  Loader2,
  UserRound,
} from "lucide-react";

interface AdminSidebarProps {
  collapsed?: boolean;
  setCollapsed?: (collapsed: boolean) => void;
}

interface StaffProfile {
  name: string;
  role: string;
  avatarUrl: string | null;
}

export default function AdminSidebar({
  collapsed = false,
  setCollapsed,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [permissions, setPermissions] = useState<Record<string, boolean> | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load permissions.");
        return response.json();
      })
      .then((data) => {
        if (active) {
          const staff = data?.user;
          if (!staff) throw new Error("Authenticated staff profile missing.");
          setPermissions(staff.permissions ?? {});
          setStaffProfile({
            name: staff.name ?? "Hospital Staff",
            role: String(staff.role ?? "Authorised staff").replace(/_/g, " "),
            avatarUrl: typeof staff.avatarUrl === "string" ? staff.avatarUrl : null,
          });
        }
      })
      .catch(() => { if (active) setPermissions({}); });
    return () => { active = false; };
  }, []);

  const navItems = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard, permission: "reports.view" },
    { name: "Staff & Access Control", href: "/admin/access-control", icon: Users, permission: "staff.view" },
    { name: "Custom Roles", href: "/admin/roles", icon: ShieldAlert, permission: "roles.manage" },
    { name: "Audit Logs", href: "/admin/audit", icon: ShieldAlert, permission: "audit.view" },
    { name: "Reports & Analytics", href: "/admin/reports", icon: BarChart3, permission: "reports.view" },
    { name: "Notifications & Alerts", href: "/admin/notifications", icon: Bell, permission: "notifications.manage" },
    { name: "Inventory Overview", href: "/admin#inventory-overview", icon: Boxes, permission: "inventory.view" },
    { name: "Settings", href: "/admin/settings", icon: Settings, permission: "settings.manage" },
    { name: "Procedure Prices", href: "/admin/procedure-prices", icon: Tags, permission: "settings.manage" },
  ];

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setAvatarMessage("");
    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error ?? "Unable to upload profile photo.");

      setStaffProfile((current) =>
        current ? { ...current, avatarUrl: data.avatarUrl } : current
      );
      setAvatarLoadFailed(false);
      setAvatarMessage("Profile photo updated.");
    } catch (error) {
      setAvatarMessage(error instanceof Error ? error.message : "Unable to upload profile photo.");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarMessage("");
    setIsUploadingAvatar(true);
    try {
      const response = await fetch("/api/profile/avatar", { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error ?? "Unable to remove profile photo.");

      setStaffProfile((current) => current ? { ...current, avatarUrl: null } : current);
      setAvatarLoadFailed(false);
      setAvatarMessage("Profile photo removed.");
    } catch (error) {
      setAvatarMessage(error instanceof Error ? error.message : "Unable to remove profile photo.");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("sparkle_staff_token");
    router.push("/");
  };

  const initials = (staffProfile?.name ?? "Staff")
    .trim()
    .split(/\\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <aside
      className={`bg-[#0F172A] text-slate-300 border-r border-slate-800 h-screen fixed left-0 top-0 flex flex-col justify-between z-40 transition-all duration-300 ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      <div>
        <div className="p-4 border-b border-slate-800 flex items-center justify-between min-h-[73px]">
          <Link
            href="/admin"
            className={`flex items-center gap-3 overflow-hidden ${
              collapsed ? "justify-center w-full" : ""
            }`}
          >
            <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
              <Image
                src="/Logo.png"
                alt="Sparkle Eye Specialist Hospital Logo"
                width={36}
                height={36}
                className="object-contain"
                priority
              />
            </div>
            {!collapsed && (
              <div className="transition-opacity duration-200">
                <h1 className="font-bold text-base leading-tight text-white whitespace-nowrap">
                  Sparkle Eye
                </h1>
                <p className="text-[10px] tracking-wider text-purple-300 uppercase font-semibold whitespace-nowrap mt-0.5">
                  Specialist Hospital
                </p>
              </div>
            )}
          </Link>
        </div>

        <nav className="p-3 space-y-1.5">
          {(permissions ? navItems.filter((item) => permissions[item.permission] === true) : []).map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.name : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-[#6D4AFF] text-white font-semibold shadow-md shadow-[#6D4AFF]/20"
                    : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-200"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? "text-white" : "text-slate-400"}`} />
                {!collapsed && <span className="truncate whitespace-nowrap">{item.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-800 space-y-2">
        <button
          onClick={() => setCollapsed?.(!collapsed)}
          className="w-full flex items-center justify-center p-2 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold">
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse Sidebar</span>
            </div>
          )}
        </button>

        <div className={`p-2 rounded-lg bg-slate-800/40 border border-slate-800/80 ${
          collapsed ? "flex justify-center" : ""
        }`}>
          <div className={`flex items-center gap-3 min-w-0 ${collapsed ? "justify-center" : ""}`}>
            <div className="w-9 h-9 rounded-full shrink-0 overflow-hidden border border-slate-700 bg-slate-700 flex items-center justify-center">
              {staffProfile?.avatarUrl && !avatarLoadFailed ? (
                <Image
                  src={staffProfile.avatarUrl}
                  alt={`${staffProfile.name} profile photo`}
                  width={36}
                  height={36}
                  unoptimized
                  className="w-full h-full object-cover"
                  onError={() => setAvatarLoadFailed(true)}
                />
              ) : (
                <span className="text-xs font-bold text-white">
                  {initials || <UserRound className="w-4 h-4" />}
                </span>
              )}
            </div>
            {!collapsed && (
              <div className="text-left min-w-0 flex-1">
                <p className="text-xs font-semibold leading-tight text-white truncate">
                  {staffProfile?.name ?? "Hospital Staff"}
                </p>
                <p className="text-[10px] text-slate-400 truncate capitalize">
                  {staffProfile?.role ?? "Authorised staff"}
                </p>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className={`mt-2 flex items-center gap-2 ${collapsed ? "justify-center" : "pl-12"}`}>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleAvatarUpload}
            />
            <button
              type="button"
              disabled={isUploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              title="Change profile photo"
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-purple-300 hover:text-white disabled:opacity-50"
            >
              {isUploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              {!collapsed && (isUploadingAvatar ? "Saving..." : "Change photo")}
            </button>
            {staffProfile?.avatarUrl && (
              <button
                type="button"
                disabled={isUploadingAvatar}
                onClick={handleRemoveAvatar}
                title="Remove profile photo"
                className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-300 disabled:opacity-50"
              >
                <Trash2 className="w-3 h-3" />
                {!collapsed && "Remove"}
              </button>
            )}
          </div>
          {!collapsed && avatarMessage && (
            <p role="status" className="mt-1 pl-12 text-[10px] text-slate-300">
              {avatarMessage}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
