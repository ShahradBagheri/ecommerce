import { useState, useEffect } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { apiService, StoreSettingsResponse } from "../services/apiService";
import Input from "../components/form/input/InputField";
import FileInput from "../components/form/input/FileInput";

export default function StoreManagement() {
  const [storeSettings, setStoreSettings] = useState<StoreSettingsResponse | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    storeName: "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [darkLogoFile, setDarkLogoFile] = useState<File | null>(null);
  const [darkBannerFile, setDarkBannerFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [darkLogoPreview, setDarkLogoPreview] = useState<string>("");
  const [darkBannerPreview, setDarkBannerPreview] = useState<string>("");

  useEffect(() => {
    loadStoreSettings();
  }, []);

  const loadStoreSettings = async () => {
    try {
      setLoading(true);
      const data = await apiService.loadStoreSettings();
      setStoreSettings(data);
      setFormData({
        storeName: data.storeName || "",
      });
      if (data.logoUrl) {
        setLogoPreview(apiService.getImageUrl(data.logoUrl));
      }
      if (data.bannerUrl) {
        setBannerPreview(apiService.getImageUrl(data.bannerUrl));
      }
      if (data.darkLogoUrl) {
        setDarkLogoPreview(apiService.getImageUrl(data.darkLogoUrl));
      }
      if (data.darkBannerUrl) {
        setDarkBannerPreview(apiService.getImageUrl(data.darkBannerUrl));
      }
    } catch (error) {
      console.error("Error loading store settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = () => {
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.storeName.trim()) {
      alert("Store name is required");
      return;
    }

    try {
      setSaving(true);

      const form = new FormData();
      form.append("storeName", formData.storeName.trim());

      if (logoFile) {
        form.append("logo", logoFile);
      }

      if (bannerFile) {
        form.append("banner", bannerFile);
      }

      if (darkLogoFile) {
        form.append("darkLogo", darkLogoFile);
      }

      if (darkBannerFile) {
        form.append("darkBanner", darkBannerFile);
      }

      const response = await apiService.updateStoreSettings(form);

      setStoreSettings(response);
      setFormData({
        storeName: response.storeName || "",
      });

      setLogoFile(null);
      setBannerFile(null);
      setDarkLogoFile(null);
      setDarkBannerFile(null);

      if (response.logoUrl) {
        setLogoPreview(apiService.getImageUrl(response.logoUrl));
      }
      if (response.bannerUrl) {
        setBannerPreview(apiService.getImageUrl(response.bannerUrl));
      }
      if (response.darkLogoUrl) {
        setDarkLogoPreview(apiService.getImageUrl(response.darkLogoUrl));
      }
      if (response.darkBannerUrl) {
        setDarkBannerPreview(apiService.getImageUrl(response.darkBannerUrl));
      }

      handleCancel();
      alert("Store settings updated successfully");
    } catch (error) {
      console.error("Error updating store settings:", error);
      alert("Failed to update store settings");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setLogoFile(null);
    setBannerFile(null);
    setDarkLogoFile(null);
    setDarkBannerFile(null);
    setLogoPreview(storeSettings?.logoUrl ? apiService.getImageUrl(storeSettings.logoUrl) : "");
    setBannerPreview(storeSettings?.bannerUrl ? apiService.getImageUrl(storeSettings.bannerUrl) : "");
    setDarkLogoPreview(storeSettings?.darkLogoUrl ? apiService.getImageUrl(storeSettings.darkLogoUrl) : "");
    setDarkBannerPreview(storeSettings?.darkBannerUrl ? apiService.getImageUrl(storeSettings.darkBannerUrl) : "");
    if (storeSettings) {
      setFormData({
        storeName: storeSettings.storeName || "",
      });
    }
  };

  return (
    <div>
      <PageMeta
        title="Store Management | Admin Dashboard"
        description="Manage store settings"
      />
      <PageBreadcrumb pageTitle="Store Management" />

      <div className="space-y-6">
        {loading ? (
          <ComponentCard title="Store Settings">
            <div className="p-6 text-center">
              <p className="text-gray-600 dark:text-gray-400">Loading store settings...</p>
            </div>
          </ComponentCard>
        ) : (
          <>
            {/* Current Settings Display */}
            {storeSettings && !showForm && (
              <ComponentCard title="Store Settings">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Current store configuration.
                  </p>
                  <button
                    onClick={handleEditClick}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                  >
                    Edit Settings
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:grid-cols-6">
                  {/* Store Name */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-6">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Store Name
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeName}
                    </p>
                  </div>

                  {/* Logo */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Logo
                    </p>
                    {storeSettings.logoUrl ? (
                      <img
                        src={apiService.getImageUrl(storeSettings.logoUrl)}
                        alt="Store logo"
                        className="h-24 w-24 rounded object-contain"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded bg-gray-200 dark:bg-gray-700">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          No logo
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Dark Logo */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Dark Logo
                    </p>
                    {storeSettings.darkLogoUrl ? (
                      <img
                        src={apiService.getImageUrl(storeSettings.darkLogoUrl)}
                        alt="Store dark logo"
                        className="h-24 w-24 rounded object-contain bg-black"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded bg-gray-900">
                        <span className="text-xs text-gray-500">No logo</span>
                      </div>
                    )}
                  </div>

                  {/* Banner */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Banner
                    </p>
                    {storeSettings.bannerUrl ? (
                      <img
                        src={apiService.getImageUrl(storeSettings.bannerUrl)}
                        alt="Store banner"
                        className="h-24 w-40 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-40 items-center justify-center rounded bg-gray-200 dark:bg-gray-700">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          No banner
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Dark Banner */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Dark Banner
                    </p>
                    {storeSettings.darkBannerUrl ? (
                      <img
                        src={apiService.getImageUrl(storeSettings.darkBannerUrl)}
                        alt="Store dark banner"
                        className="h-24 w-40 rounded object-cover bg-black"
                      />
                    ) : (
                      <div className="flex h-24 w-40 items-center justify-center rounded bg-gray-900">
                        <span className="text-xs text-gray-500">No banner</span>
                      </div>
                    )}
                  </div>
                </div>
              </ComponentCard>
            )}

            {/* Edit Form */}
            {showForm && (
              <ComponentCard title="Edit Store Settings">
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                  <h3 className="mb-4 text-lg font-medium text-gray-900 dark:text-white">
                    Update Store Configuration
                  </h3>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Store Name Input */}
                    <Input
                      label="Store Name"
                      type="text"
                      value={formData.storeName}
                      onChange={(e) =>
                        setFormData((s) => ({
                          ...s,
                          storeName: e.target.value,
                        }))
                      }
                      placeholder="Enter store name"
                      required
                    />

                    {/* Logo Upload */}
                    <div>
                      <FileInput
                        label="Store Logo"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          setLogoFile(file);
                          setLogoPreview(file ? URL.createObjectURL(file) : logoPreview);
                        }}
                      />
                      {logoPreview && (
                        <div className="mt-2">
                          <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">
                            Preview:
                          </p>
                          <img
                            src={logoPreview}
                            alt="Logo preview"
                            className="h-24 w-24 rounded-lg object-contain border border-gray-200 dark:border-gray-700"
                          />
                        </div>
                      )}
                    </div>

                    {/* Banner Upload */}
                    <div>
                      <FileInput
                        label="Store Banner"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          setBannerFile(file);
                          setBannerPreview(file ? URL.createObjectURL(file) : bannerPreview);
                        }}
                      />
                      {bannerPreview && (
                        <div className="mt-2">
                          <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">
                            Preview:
                          </p>
                          <img
                            src={bannerPreview}
                            alt="Banner preview"
                            className="h-24 w-40 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                          />
                        </div>
                      )}
                    </div>

                    {/* Dark Logo Upload */}
                    <div>
                      <FileInput
                        label="Store Dark Logo"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          setDarkLogoFile(file);
                          setDarkLogoPreview(file ? URL.createObjectURL(file) : darkLogoPreview);
                        }}
                      />
                      {darkLogoPreview && (
                        <div className="mt-2">
                          <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">
                            Preview:
                          </p>
                          <img
                            src={darkLogoPreview}
                            alt="Dark logo preview"
                            className="h-24 w-24 rounded-lg object-contain border border-gray-200 dark:border-gray-700 bg-black"
                          />
                        </div>
                      )}
                    </div>

                    {/* Dark Banner Upload */}
                    <div>
                      <FileInput
                        label="Store Dark Banner"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          setDarkBannerFile(file);
                          setDarkBannerPreview(file ? URL.createObjectURL(file) : darkBannerPreview);
                        }}
                      />
                      {darkBannerPreview && (
                        <div className="mt-2">
                          <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">
                            Preview:
                          </p>
                          <img
                            src={darkBannerPreview}
                            alt="Dark banner preview"
                            className="h-24 w-40 rounded-lg object-cover border border-gray-200 dark:border-gray-700 bg-black"
                          />
                        </div>
                      )}
                    </div>

                    {/* Form Actions */}
                    <div className="flex gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50 hover:bg-blue-700"
                      >
                        {saving ? "Saving..." : "Update"}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancel}
                        className="rounded-lg bg-gray-500 px-4 py-2 text-white hover:bg-gray-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </ComponentCard>
            )}
          </>
        )}
      </div>
    </div>
  );
}
