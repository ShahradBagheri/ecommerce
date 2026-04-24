import { useState, useEffect } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon } from "../icons";
import { apiService, MovementTypeResponse, SaveMovementTypeRequest, UpdateMovementTypeRequest } from "../services/apiService";

export default function MovementTypeManagement() {
  const [movementTypes, setMovementTypes] = useState<MovementTypeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMovementType, setEditingMovementType] = useState<MovementTypeResponse | null>(null);
  const [formData, setFormData] = useState({ name: "", movementDirection: "POSITIVE" as "POSITIVE" | "NEGATIVE" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadMovementTypes();
  }, []);

  const loadMovementTypes = async () => {
    try {
      setLoading(true);
      const data = await apiService.getMovementTypes();
      setMovementTypes(data);
    } catch (error) {
      console.error("Error loading movement types:", error);
      alert("Failed to load movement types");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      setSaving(true);
      if (editingMovementType) {
        await apiService.updateMovementType({
          id: editingMovementType.id,
          name: formData.name.trim(),
          movementDirection: formData.movementDirection,
        });
      } else {
        await apiService.saveMovementType({
          name: formData.name.trim(),
          movementDirection: formData.movementDirection,
        });
      }
      await loadMovementTypes();
      setShowForm(false);
      setEditingMovementType(null);
      setFormData({ name: "", movementDirection: "POSITIVE" });
    } catch (error) {
      console.error("Error saving movement type:", error);
      alert("Failed to save movement type");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (movementType: MovementTypeResponse) => {
    setEditingMovementType(movementType);
    setFormData({ name: movementType.name, movementDirection: movementType.movementDirection });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this movement type?")) return;
    try {
      await apiService.deleteMovementType(id);
      await loadMovementTypes();
    } catch (error) {
      console.error("Error deleting movement type:", error);
      alert("Failed to delete movement type");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingMovementType(null);
    setFormData({ name: "", movementDirection: "POSITIVE" });
  };

  return (
    <div>
      <PageMeta title="Movement Type Management | Admin Dashboard" description="Manage movement types" />
      <PageBreadcrumb pageTitle="Movement Type Management" />

      <div className="space-y-6">
        <ComponentCard title="Movement Types">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage your movement types</p>
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Movement Type</button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{editingMovementType ? "Edit Movement Type" : "Add New Movement Type"}</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Name</label>
                  <input className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg" value={formData.name} onChange={(e) => setFormData((s) => ({ ...s, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Direction</label>
                  <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" value={formData.movementDirection} onChange={(e) => setFormData((s) => ({ ...s, movementDirection: e.target.value as "POSITIVE" | "NEGATIVE" }))} required>
                    <option value="POSITIVE">Positive (Addition)</option>
                    <option value="NEGATIVE">Negative (Subtraction)</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{saving ? "Saving..." : (editingMovementType ? "Update" : "Create")}</button>
                  <button type="button" onClick={handleCancel} className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-500">Loading movement types...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-auto">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Direction</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                  {movementTypes.map((movementType) => (
                    <tr key={movementType.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-4 py-4 text-sm text-gray-900 dark:text-white">{movementType.id}</td>
                      <td className="px-4 py-4 text-sm text-gray-900 dark:text-white">{movementType.name}</td>
                      <td className="px-4 py-4 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${movementType.movementDirection === 'POSITIVE' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                          {movementType.movementDirection}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm font-medium">
                        <button onClick={() => handleEdit(movementType)} className="text-blue-600 hover:text-blue-800 mr-3">
                          <PencilIcon />
                        </button>
                        <button onClick={() => handleDelete(movementType.id)} className="text-red-600 hover:text-red-800">
                          <TrashBinIcon />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {movementTypes.length === 0 && <div className="text-center py-8 text-gray-500 dark:text-gray-400">No movement types available. Add one.</div>}
            </div>
          )}
        </ComponentCard>
      </div>
    </div>
  );
}
