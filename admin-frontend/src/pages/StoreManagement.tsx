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
    storeTelephone: "",
    storeEmail: "",
    storeMobile: "",
    storeAddress: "",
    storeTelegramUrl: "",
    storeInstagramUrl: "",
    storeLanguage: "",
    allowNegativeStock: false,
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

  const populateForm = (data: StoreSettingsResponse) => {
    setFormData({
      storeName: data.storeName || "",
      storeTelephone: data.storeTelephone || "",
      storeEmail: data.storeEmail || "",
      storeMobile: data.storeMobile || "",
      storeAddress: data.storeAddress || "",
      storeTelegramUrl: data.storeTelegramUrl || "",
      storeInstagramUrl: data.storeInstagramUrl || "",
      storeLanguage: data.storeLanguage || "",
      allowNegativeStock: data.allowNegativeStock === true,
    });
  };

  const populatePreviews = (data: StoreSettingsResponse | null) => {
    setLogoPreview(data?.logoUrl ? apiService.getImageUrl(data.logoUrl) : "");
    setBannerPreview(data?.bannerUrl ? apiService.getImageUrl(data.bannerUrl) : "");
    setDarkLogoPreview(data?.darkLogoUrl ? apiService.getImageUrl(data.darkLogoUrl) : "");
    setDarkBannerPreview(data?.darkBannerUrl ? apiService.getImageUrl(data.darkBannerUrl) : "");
  };

  const loadStoreSettings = async () => {
    try {
      setLoading(true);
      const data = await apiService.loadStoreSettings();
      setStoreSettings(data);
      populateForm(data);
      populatePreviews(data);
    } catch (error) {
      console.error("Error loading store settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const refreshStoreSettings = async () => {
    try {
      const data = await apiService.loadStoreSettings();
      setStoreSettings(data);
      populateForm(data);
      populatePreviews(data);
    } catch (error) {
      console.error("Error refreshing store settings:", error);
    }
  };

  const handleEditClick = () => {
    if (storeSettings) {
      populateForm(storeSettings);
      populatePreviews(storeSettings);
    }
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
      form.append("storeTelephone", formData.storeTelephone.trim());
      form.append("storeEmail", formData.storeEmail.trim());
      form.append("storeMobile", formData.storeMobile.trim());
      form.append("storeAddress", formData.storeAddress.trim());
      form.append("storeTelegramUrl", formData.storeTelegramUrl.trim());
      form.append("storeInstagramUrl", formData.storeInstagramUrl.trim());
      form.append("storeLanguage", formData.storeLanguage.trim());
      form.append("allowNegativeStock", String(formData.allowNegativeStock));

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
      setLogoFile(null);
      setBannerFile(null);
      setDarkLogoFile(null);
      setDarkBannerFile(null);

      await refreshStoreSettings();

      alert("Store settings updated successfully");
    } catch (error) {
      console.error("Error updating store settings:", error);
      alert("Failed to update store settings");
    } finally {
      setSaving(false);
    }
  };

  const resetFormWithSettings = (settings: StoreSettingsResponse | null) => {
    setLogoFile(null);
    setBannerFile(null);
    setDarkLogoFile(null);
    setDarkBannerFile(null);
    populatePreviews(settings);
    if (settings) {
      populateForm(settings);
    }
  };

  const handleCancel = () => {
    resetFormWithSettings(storeSettings);
    setShowForm(false);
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

                  {/* Store Telephone */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-3">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Telephone
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeTelephone || "Not set"}
                    </p>
                  </div>

                  {/* Store Email */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-3">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Email
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeEmail || "Not set"}
                    </p>
                  </div>

                  {/* Store Mobile */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-3">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Mobile
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeMobile || "Not set"}
                    </p>
                  </div>

                  {/* Store Address */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-3">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Address
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeAddress || "Not set"}
                    </p>
                  </div>

                  {/* Store Telegram URL */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-3">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Telegram
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeTelegramUrl || "Not set"}
                    </p>
                  </div>

                  {/* Store Instagram URL */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-3">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Instagram
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeInstagramUrl || "Not set"}
                    </p>
                  </div>

                  {/* Store Language */}
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800 lg:col-span-3">
                    <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                      Language
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {storeSettings.storeLanguage || "Not set"}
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

                    {/* Store Telephone Input */}
                    <Input
                      label="Store Telephone"
                      type="text"
                      value={formData.storeTelephone}
                      onChange={(e) =>
                        setFormData((s) => ({
                          ...s,
                          storeTelephone: e.target.value,
                        }))
                      }
                      placeholder="Enter store telephone"
                    />

                    {/* Store Email Input */}
                    <Input
                      label="Store Email"
                      type="email"
                      value={formData.storeEmail}
                      onChange={(e) =>
                        setFormData((s) => ({
                          ...s,
                          storeEmail: e.target.value,
                        }))
                      }
                      placeholder="Enter store email"
                    />

                    {/* Store Mobile Input */}
                    <Input
                      label="Store Mobile"
                      type="text"
                      value={formData.storeMobile}
                      onChange={(e) =>
                        setFormData((s) => ({
                          ...s,
                          storeMobile: e.target.value,
                        }))
                      }
                      placeholder="Enter store mobile"
                    />

                    {/* Store Address Input */}
                    <Input
                      label="Store Address"
                      type="text"
                      value={formData.storeAddress}
                      onChange={(e) =>
                        setFormData((s) => ({
                          ...s,
                          storeAddress: e.target.value,
                        }))
                      }
                      placeholder="Enter store address"
                    />

                    {/* Store Telegram URL Input */}
                    <Input
                      label="Store Telegram URL"
                      type="url"
                      value={formData.storeTelegramUrl}
                      onChange={(e) =>
                        setFormData((s) => ({
                          ...s,
                          storeTelegramUrl: e.target.value,
                        }))
                      }
                      placeholder="Enter Telegram URL"
                    />

                    {/* Store Instagram URL Input */}
                    <Input
                      label="Store Instagram URL"
                      type="url"
                      value={formData.storeInstagramUrl}
                      onChange={(e) =>
                        setFormData((s) => ({
                          ...s,
                          storeInstagramUrl: e.target.value,
                        }))
                      }
                      placeholder="Enter Instagram URL"
                    />

                    {/* Store Language Select */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-900 dark:text-white">
                        Store Language
                      </label>
                      <select
                        value={formData.storeLanguage}
                        onChange={(e) =>
                          setFormData((s) => ({
                            ...s,
                            storeLanguage: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 dark:focus:border-blue-500 dark:focus:ring-blue-500"
                      >
                        <option value="">Select Language</option>
                        <option value="PERSIAN">Persian</option>
                        <option value="ENGLISH">English</option>
                      </select>
                    </div>

                    {/* Logo Upload */}
                    <label className="flex items-center gap-2 text-sm dark:text-white">
                      <input type="checkbox" checked={formData.allowNegativeStock}
                        onChange={(e) => setFormData((s) => ({ ...s, allowNegativeStock: e.target.checked }))} />
                      Allow negative stock for admin inventory adjustments
                    </label>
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
