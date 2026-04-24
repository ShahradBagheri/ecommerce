import React, { useState, useEffect } from "react";
import GridShape from "../../components/common/GridShape";
import { Link } from "react-router";
import ThemeTogglerTwo from "../../components/common/ThemeTogglerTwo";
import { apiService, StoreSettingsResponse } from "../../services/apiService";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  const getLogoUrl = () => {
    if (!storeSettings) return "/images/logo/auth-logo.svg";
    return storeSettings.logoUrl ? apiService.getImageUrl(storeSettings.logoUrl) : "/images/logo/auth-logo.svg";
  };

  const getDarkLogoUrl = () => {
    if (!storeSettings) return "/images/logo/auth-logo.svg";
    return storeSettings.darkLogoUrl ? apiService.getImageUrl(storeSettings.darkLogoUrl) : "/images/logo/auth-logo.svg";
  };
  return (
    <div className="relative p-6 bg-white z-1 dark:bg-gray-900 sm:p-0">
      <div className="relative flex flex-col justify-center w-full h-screen lg:flex-row dark:bg-gray-900 sm:p-0">
        {children}
        <div className="items-center hidden w-full h-full lg:w-1/2 bg-brand-950 dark:bg-white/5 lg:grid">
          <div className="relative flex items-center justify-center z-1">
            {/* <!-- ===== Common Grid Shape Start ===== --> */}
            <GridShape />
            <div className="flex flex-col items-center max-w-xs">
              <Link to="/" className="block mb-4">
                <img
                  className="h-12 w-auto max-w-48 object-contain dark:hidden"
                  src={getLogoUrl()}
                  alt="Logo"
                />
                <img
                  className="hidden h-12 w-auto max-w-48 object-contain dark:block"
                  src={getDarkLogoUrl()}
                  alt="Logo"
                />
              </Link>
              <p className="text-center text-gray-400 dark:text-white/60">
                Free and Open-Source Tailwind CSS Admin Dashboard Template
              </p>
            </div>
          </div>
        </div>
        <div className="fixed z-50 hidden bottom-6 right-6 sm:block">
          <ThemeTogglerTwo />
        </div>
      </div>
    </div>
  );
}
