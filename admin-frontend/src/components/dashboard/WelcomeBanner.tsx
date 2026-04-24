import { useAuth } from "../../context/AuthContext";
import { useState, useEffect } from "react";
import { apiService, StoreSettingsResponse } from "../../services/apiService";

export default function WelcomeBanner() {
  const { user } = useAuth();
  const [storeSettings, setStoreSettings] = useState<StoreSettingsResponse | null>(null);

  useEffect(() => {
    const loadStoreSettings = async () => {
      try {
        const settings = await apiService.loadStoreSettings();
        setStoreSettings(settings);
      } catch (error) {
        console.error("Error loading store settings:", error);
      }
    };

    loadStoreSettings();
  }, []);

  const currentHour = new Date().getHours();
  const getGreeting = () => {
    if (currentHour < 12) return "Good Morning";
    if (currentHour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const getDate = () => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getLogoUrl = () => {
    if (!storeSettings) return "/images/logo/logo.svg";
    return storeSettings.logoUrl ? apiService.getImageUrl(storeSettings.logoUrl) : "/images/logo/logo.svg";
  };

  const getDarkLogoUrl = () => {
    if (!storeSettings) return "/images/logo/logo-dark.svg";
    return storeSettings.darkLogoUrl ? apiService.getImageUrl(storeSettings.darkLogoUrl) : "/images/logo/logo-dark.svg";
  };

  return (
    <div className="col-span-12 rounded-2xl border border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 dark:border-blue-800/30 p-6 md:p-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        {/* Left Section - Welcome Text */}
        <div className="flex-1">
          <div className="mb-4 flex items-center gap-3">
            <img
              src={getLogoUrl()}
              alt="Dashboard Logo"
              className="h-6 w-auto max-w-20 object-contain dark:hidden"
            />
            <img
              src={getDarkLogoUrl()}
              alt="Dashboard Logo"
              className="hidden h-6 w-auto max-w-20 object-contain dark:block"
            />
          </div>
          
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            {getGreeting()}, {user?.username || "Admin"}!
          </h1>
          
          <p className="text-gray-600 dark:text-gray-300 text-lg mb-4">
            Welcome back to your dashboard. Here's what you need to know today.
          </p>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            {getDate()}
          </p>
        </div>

        {/* Right Section - Quick Stats */}
        <div className="grid grid-cols-3 gap-4 md:gap-6 w-full md:w-auto">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-500/20 dark:bg-blue-500/30 mb-2">
              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                📊
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Dashboard</p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-500/20 dark:bg-green-500/30 mb-2">
              <span className="text-lg font-bold text-green-600 dark:text-green-400">
                ✓
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Active</p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-purple-500/20 dark:bg-purple-500/30 mb-2">
              <span className="text-lg font-bold text-purple-600 dark:text-purple-400">
                ⚡
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Ready</p>
          </div>
        </div>
      </div>
    </div>
  );
}
