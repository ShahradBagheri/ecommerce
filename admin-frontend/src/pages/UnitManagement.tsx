import { useState, useEffect } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon } from "../icons";
import { apiService, UnitResponse, SaveUnitRequest, UpdateUnitRequest } from "../services/apiService";

export default function UnitManagement() {
  const [units, setUnits] = useState<UnitResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUnit, setEditingUnit] = useState<UnitResponse | null>(null);
  const [formData, setFormData] = useState({ name: "", shortName: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUnits();
  }, []);

  const loadUnits = async () => {
    try {
      setLoading(true);
      const data = await apiService.getUnits();
      setUnits(data);
    } catch (error) {
      console.error("Error loading units:", error);
      alert("Failed to load units");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.shortName.trim()) return;

    try {
      setSaving(true);
      if (editingUnit) {
        await apiService.updateUnit({
          id: editingUnit.id,
          name: formData.name.trim(),
          shortName: formData.shortName.trim(),
        });
      } else {
        await apiService.saveUnit({
          name: formData.name.trim(),
          shortName: formData.shortName.trim(),
        });
      }
      await loadUnits();
      setShowForm(false);
      setEditingUnit(null);
      setFormData({ name: "", shortName: "" });
    } catch (error) {
      console.error("Error saving unit:", error);
      alert("Failed to save unit");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (unit: UnitResponse) => {
    setEditingUnit(unit);
    setFormData({ name: unit.name, shortName: unit.shortName });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this unit?")) return;
    try {
      await apiService.deleteUnit(id);
      await loadUnits();
    } catch (error) {
      console.error("Error deleting unit:", error);
      alert("Failed to delete unit");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingUnit(null);
    setFormData({ name: "", shortName: "" });
  };

  return (
    <div>
      <PageMeta title="Unit Management | Admin Dashboard" description="Manage units" />
      <PageBreadcrumb pageTitle="Unit Management" />

      <div className="space-y-6">
        <ComponentCard title="Units">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage your units</p>
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Unit</button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{editingUnit ? "Edit Unit" : "Add New Unit"}</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Unit Name</label>
                  <input className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg" value={formData.name} onChange={(e) => setFormData((s) => ({ ...s, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Short Name</label>
                  <input className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg" value={formData.shortName} onChange={(e) => setFormData((s) => ({ ...s, shortName: e.target.value }))} required />
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{saving ? "Saving..." : (editingUnit ? "Update" : "Create")}</button>
                  <button type="button" onClick={handleCancel} className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-500">Loading units...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-auto">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Short Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                  {units.map((unit) => (
                    <tr key={unit.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-4 py-4 text-sm text-gray-900 dark:text-white">{unit.id}</td>
                      <td className="px-4 py-4 text-sm text-gray-900 dark:text-white">{unit.name}</td>
                      <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">{unit.shortName}</td>
                      <td className="px-4 py-4 text-sm font-medium">
                        <button onClick={() => handleEdit(unit)} className="text-blue-600 hover:text-blue-800 mr-3">
                          <PencilIcon />
                        </button>
                        <button onClick={() => handleDelete(unit.id)} className="text-red-600 hover:text-red-800">
                          <TrashBinIcon />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {units.length === 0 && <div className="text-center py-8 text-gray-500 dark:text-gray-400">No units available. Add one.</div>}
            </div>
          )}
        </ComponentCard>
      </div>
    </div>
  );
}