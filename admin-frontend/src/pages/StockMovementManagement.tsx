import { useState, useEffect, useCallback } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon } from "../icons";
import { apiService, StockMovementResponse, StockMovementSearchCriteria, ProductResponse, ProductVariantResponse, UnitResponse, MovementTypeResponse } from "../services/apiService";
import FilterableTable, { FilterableTableColumn, FilterableTableRow } from "./Tables/FilterableTable";
import Input from "../components/form/input/InputField";
import Combobox from "../components/form/Combobox";

export default function StockMovementManagement() {
  const [stockMovements, setStockMovements] = useState<StockMovementResponse[]>([]);
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({
    productName: "",
    productVariantName: "",
  });
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [productVariants, setProductVariants] = useState<ProductVariantResponse[]>([]);
  const [units, setUnits] = useState<UnitResponse[]>([]);
  const [movementTypes, setMovementTypes] = useState<MovementTypeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingStockMovement, setEditingStockMovement] = useState<StockMovementResponse | null>(null);
  const [formData, setFormData] = useState({ productId: undefined as number | undefined, productVariantId: undefined as number | undefined, moveAmount: 0, movementTypeId: undefined as number | undefined });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadMeta();
  }, []);

  const loadMeta = async () => {
    try {
      setLoading(true);
      const [p, pv, u, mt] = await Promise.all([
        apiService.getProductsByStockType("SHARED"),
        apiService.getProductVariantsByProductStockType("VARIANT"),
        apiService.getUnits(),
        apiService.getMovementTypes(),
      ]);
      setProducts(p);
      setProductVariants(pv);
      setUnits(u);
      setMovementTypes(mt);
    } catch (error) {
      console.error("Error loading stock movement lookups:", error);
      alert("Failed to load stock movement metadata");
    } finally {
      setLoading(false);
    }
  };

  const fetchStockMovements = useCallback(async () => {
    try {
      setTableLoading(true);
      setTableError(null);

      const criteria: StockMovementSearchCriteria = {
        productName: filters.productName || "",
        productVariantName: filters.productVariantName || "",
      };

      const response = await apiService.searchStockMovement(criteria, page, pageSize);
      setStockMovements(response.content);
      setTableData(mapStockMovementsToRows(response.content));
      setTotal(response.totalElements);
    } catch (error) {
      console.error("Error fetching stock movements:", error);
      setTableError("Failed to load stock movements.");
    } finally {
      setTableLoading(false);
    }
  }, [filters, page, pageSize, products, productVariants, units]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStockMovements();
    }, 400);

    return () => clearTimeout(timer);
  }, [fetchStockMovements]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (((formData.productId === undefined || formData.productId === 0) && (formData.productVariantId === undefined || formData.productVariantId === 0)) ||
        ((formData.productId !== undefined && formData.productId > 0) && (formData.productVariantId !== undefined && formData.productVariantId > 0)) ||
        formData.moveAmount <= 0 || !formData.movementTypeId) {
      alert("Please select either a Product OR a Product Variant (not both), enter a valid amount, and select a movement type.");
      return;
    }

    try {
      setSaving(true);

      if (editingStockMovement) {
        await apiService.updateStockMovement({
          id: editingStockMovement.id,
          productId: formData.productId || 0,
          productVariantId: formData.productVariantId || 0,
          moveAmount: formData.moveAmount,
          movementTypeId: formData.movementTypeId!,
        });
      } else {
        await apiService.saveStockMovement({
          productId: formData.productId || 0,
          productVariantId: formData.productVariantId || 0,
          moveAmount: formData.moveAmount,
          movementTypeId: formData.movementTypeId!,
        });
      }

      await fetchStockMovements();
      setShowForm(false);
      setEditingStockMovement(null);
      setFormData({ productId: undefined, productVariantId: undefined, moveAmount: 0, movementTypeId: undefined });
    } catch (error) {
      console.error("Error saving stock movement:", error);
      alert(error instanceof Error ? error.message : "Failed to save stock movement");
    } finally {
      setSaving(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const handleEdit = (stockMovement: StockMovementResponse) => {
    setEditingStockMovement(stockMovement);
    setFormData({
      productId: stockMovement.productId,
      productVariantId: stockMovement.productVariantId,
      moveAmount: stockMovement.moveAmount,
      movementTypeId: stockMovement.movementTypeId,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this stock movement?")) return;
    try {
      await apiService.deleteStockMovement(id);
      await fetchStockMovements();
    } catch (error) {
      console.error("Error deleting stock movement:", error);
      alert("Failed to delete stock movement");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingStockMovement(null);
    setFormData({ productId: undefined, productVariantId: undefined, moveAmount: 0, movementTypeId: undefined });
  };

  const findProductName = (productId: number) => {
    return products.find((p) => p.id === productId)?.name || "Unknown";
  };

  const findVariantName = (variantId: number) => {
    const variant = productVariants.find((pv) => pv.id === variantId);
    if (!variant) return "Unknown";
    const unit = units.find((u) => u.id === variant.unitId);
    return `${variant.amount} ${unit?.name || 'Unknown Unit'}`;
  };

  const findMovementTypeName = (movementTypeId: number) => {
    return movementTypes.find((mt) => mt.id === movementTypeId)?.name || "Unknown";
  };

  const getMovementTypeColor = (movementTypeId: number) => {
    const movementType = movementTypes.find((mt) => mt.id === movementTypeId);
    if (!movementType) return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";

    switch (movementType.movementDirection) {
      case "POSITIVE":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "NEGATIVE":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const columns: FilterableTableColumn[] = [
    { key: "id", label: "ID", filterable: false },
    { key: "productName", label: "Product", type: "text", filterable: true },
    { key: "productVariantName", label: "Variant", type: "text", filterable: true },
    { key: "movementType", label: "Movement Type", filterable: false },
    { key: "amount", label: "Amount", filterable: false },
    { key: "actions", label: "Actions", filterable: false },
  ];

  const mapStockMovementsToRows = (stockMovements: StockMovementResponse[]): FilterableTableRow[] =>
    stockMovements.map((movement) => ({
      id: movement.id,
      productName: movement.productName,
      productVariantName: movement.productVariantName,
      movementType: (
        <span className={`px-2 py-1 rounded text-xs font-medium ${getMovementTypeColor(movement.movementTypeId)}`}>
          {findMovementTypeName(movement.movementTypeId)}
        </span>
      ),
      amount: movement.moveAmount,
      actions: (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => handleEdit(movement)} className="text-blue-600 hover:text-blue-800">
            <PencilIcon />
          </button>
          <button onClick={() => handleDelete(movement.id)} className="text-red-600 hover:text-red-800">
            <TrashBinIcon />
          </button>
        </div>
      ),
    }));

  return (
    <div>
      <PageMeta title="Stock Movement Management | Admin Dashboard" description="Manage stock movements" />
      <PageBreadcrumb pageTitle="Stock Movement Management" />

      <div className="space-y-6">
        <ComponentCard title="Stock Movements">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage product stock movements</p>
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Stock Movement</button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{editingStockMovement ? "Edit Stock Movement" : "Add New Stock Movement"}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Select either a Product OR a Product Variant (not both). You can start with no selection and choose which field to fill. The other field will be disabled when one is selected.</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Combobox
                  label="Product"
                  placeholder="Select product"
                  value={formData.productId}
                  options={products.map((product) => ({
                    value: product.id,
                    label: product.name,
                  }))}
                  onChange={(value) => setFormData((s) => ({ ...s, productId: value as number | undefined, productVariantId: undefined }))}
                  disabled={formData.productVariantId !== undefined && formData.productVariantId > 0}
                  allowEmpty
                  emptyOptionLabel="No product"
                />
                <Combobox
                  label="Product Variant"
                  placeholder="Select variant"
                  value={formData.productVariantId}
                  options={productVariants.map((variant) => {
                    const unit = units.find((u) => u.id === variant.unitId);
                    return {
                      value: variant.id,
                      label: `${variant.amount} ${unit?.name || 'Unknown Unit'}`,
                      secondary: variant.productName,
                    };
                  })}
                  onChange={(value) => setFormData((s) => ({ ...s, productVariantId: value as number | undefined, productId: undefined }))}
                  disabled={formData.productId !== undefined && formData.productId > 0}
                  allowEmpty
                  emptyOptionLabel="No variant"
                />
                <Combobox
                  label="Movement Type"
                  placeholder="Select movement type"
                  value={formData.movementTypeId}
                  options={movementTypes.map((movementType) => ({
                    value: movementType.id,
                    label: movementType.name,
                    secondary: movementType.movementDirection,
                  }))}
                  onChange={(value) => setFormData((s) => ({ ...s, movementTypeId: value as number | undefined }))}
                  allowEmpty
                  emptyOptionLabel="Select movement type"
                  required
                />
                <div>
                  <Input
                    label="Movement Amount"
                    type="number"
                    step={0.01}
                    value={formData.moveAmount}
                    onChange={(e) => setFormData((s) => ({ ...s, moveAmount: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{saving ? "Saving..." : (editingStockMovement ? "Update" : "Create")}</button>
                  <button type="button" onClick={handleCancel} className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="mt-2 text-gray-500">Loading stock movements...</p></div>
          ) : (
            <FilterableTable
              columns={columns}
              data={tableData}
              filters={filters}
              loading={tableLoading}
              error={tableError}
              onFilterChange={handleFilterChange}
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
            />
          )}
        </ComponentCard>
      </div>
    </div>
  );
}
