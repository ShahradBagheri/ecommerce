import { useState, useEffect, useCallback } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon } from "../icons";
import { apiService, ProductPriceResponse, ProductPriceSearchCriteria, ProductVariantResponse, ProductResponse, UnitResponse } from "../services/apiService";
import FilterableTable, { FilterableTableColumn, FilterableTableRow } from "./Tables/FilterableTable";
import Input from "../components/form/input/InputField";
import Combobox from "../components/form/Combobox";

export default function ProductPriceManagement() {
  const [productPrices, setProductPrices] = useState<ProductPriceResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({
    productName: "",
    variant: "",
  });
  const [productVariants, setProductVariants] = useState<ProductVariantResponse[]>([]);
  const [units, setUnits] = useState<UnitResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProductPrice, setEditingProductPrice] = useState<ProductPriceResponse | null>(null);
  const [formData, setFormData] = useState({ variantId: 0, basePrice: 0, salePrice: 0, startDate: "", endDate: "" });
  const [saving, setSaving] = useState(false);

  const formatDate = (date?: string | null) =>
    date ? new Date(date).toLocaleDateString() : "";

  useEffect(() => {
    loadMeta();
  }, []);

  const loadMeta = async () => {
    try {
      setLoading(true);
      const [p, pv, u] = await Promise.all([
        apiService.getProducts(),
        apiService.getProductVariants(),
        apiService.getUnits(),
      ]);
      setProducts(p);
      setProductVariants(pv);
      setUnits(u);
    } catch (error) {
      console.error("Error loading product prices metadata:", error);
      alert("Failed to load product prices metadata");
    } finally {
      setLoading(false);
    }
  };

  const fetchProductPrices = useCallback(async () => {
    try {
      setTableLoading(true);
      setTableError(null);

      const criteria: ProductPriceSearchCriteria = {
        productName: filters.productName || "",
        variantName: filters.variant || "",
      };

      const response = await apiService.searchProductPrice(criteria, page, pageSize);
      setProductPrices(response.content);
      setTableData(mapProductPricesToRows(response.content));
      setTotal(response.totalElements);
    } catch (error) {
      console.error("Error fetching product prices:", error);
      setTableError("Failed to load product prices.");
    } finally {
      setTableLoading(false);
    }
  }, [filters, page, pageSize, products, productVariants, units]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProductPrices();
    }, 400);

    return () => clearTimeout(timer);
  }, [fetchProductPrices]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.variantId || formData.basePrice <= 0 || !formData.startDate) return;

    try {
      setSaving(true);

      if (editingProductPrice) {
        await apiService.updateProductPrice({
          id: editingProductPrice.id,
          variantId: formData.variantId,
          basePrice: formData.basePrice,
          salePrice: formData.salePrice === 0 ? null : formData.salePrice,
          startDate: formData.startDate,
          endDate: formData.endDate,
        });
      } else {
        await apiService.saveProductPrice({
          variantId: formData.variantId,
          basePrice: formData.basePrice,
          salePrice: formData.salePrice === 0 ? null : formData.salePrice,
          startDate: formData.startDate,
          endDate: formData.endDate,
        });
      }

      await fetchProductPrices();
      setShowForm(false);
      setEditingProductPrice(null);
      setFormData({ variantId: 0, basePrice: 0, salePrice: 0, startDate: "", endDate: "" });
    } catch (error) {
      console.error("Error saving product price:", error);
      alert("Failed to save product price");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (productPrice: ProductPriceResponse) => {
    setEditingProductPrice(productPrice);
    setFormData({
      variantId: productPrice.variantId,
      basePrice: productPrice.basePrice,
      salePrice: productPrice.salePrice,
      startDate: productPrice.startDate,
      endDate: productPrice.endDate,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product price?")) return;
    try {
      await apiService.deleteProductPrice(id);
      await fetchProductPrices();
    } catch (error) {
      console.error("Error deleting product price:", error);
      alert("Failed to delete product price");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProductPrice(null);
    setFormData({ variantId: 0, basePrice: 0, salePrice: 0, startDate: "", endDate: "" });
  };

  const columns: FilterableTableColumn[] = [
    { key: "id", label: "ID", filterable: false },
    { key: "variant", label: "Variant", type: "text", filterable: true },
    { key: "basePrice", label: "Base Price", filterable: false },
    { key: "salePrice", label: "Sale Price", filterable: false },
    { key: "startDate", label: "Start Date", filterable: false },
    { key: "endDate", label: "End Date", filterable: false },
    { key: "actions", label: "Actions", filterable: false },
  ];

  const mapProductPricesToRows = (productPrices: ProductPriceResponse[]): FilterableTableRow[] =>
    productPrices.map((productPrice) => ({
      id: productPrice.id,
      variant: productPrice.variantName,
      basePrice: `$${productPrice.basePrice.toFixed(2)}`,
      salePrice: productPrice.salePrice ? `$${productPrice.salePrice.toFixed(2)}` : "-",
      startDate: formatDate(productPrice.startDate),
      endDate: formatDate(productPrice.endDate),

      actions: (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => handleEdit(productPrice)} className="text-blue-600 hover:text-blue-800">
            <PencilIcon />
          </button>
          <button onClick={() => handleDelete(productPrice.id)} className="text-red-600 hover:text-red-800">
            <TrashBinIcon />
          </button>
        </div>
      ),
    }));

  return (
    <div>
      <PageMeta title="Product Price Management | Admin Dashboard" description="Manage product prices" />
      <PageBreadcrumb pageTitle="Product Price Management" />

      <div className="space-y-6">
        <ComponentCard title="Product Prices">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage your product prices</p>
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Product Price</button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{editingProductPrice ? "Edit Product Price" : "Add New Product Price"}</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Combobox
                  label="Product Variant"
                  placeholder="Select variant"
                  value={formData.variantId}
                  options={productVariants.map((variant) => {
                    const unit = units.find((u) => u.id === variant.unitId);
                    return {
                      value: variant.id,
                      label: `${variant.amount} ${unit?.name || 'Unknown Unit'}`,
                      secondary: variant.productName,
                    };
                  })}
                  onChange={(value) => setFormData((s) => ({ ...s, variantId: Number(value) }))}
                />
                <div>
                  <Input
                    label="Base Price"
                    type="number"
                    step={0.01}
                    value={formData.basePrice}
                    onChange={(e) => setFormData((s) => ({ ...s, basePrice: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div>
                  <Input
                    label="Sale Price (Optional)"
                    type="number"
                    step={0.01}
                    value={formData.salePrice}
                    onChange={(e) => setFormData((s) => ({ ...s, salePrice: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <Input
                    label="Start Date"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData((s) => ({ ...s, startDate: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Input
                    label="End Date"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData((s) => ({ ...s, endDate: e.target.value }))}
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{saving ? "Saving..." : (editingProductPrice ? "Update" : "Create")}</button>
                  <button type="button" onClick={handleCancel} className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="mt-2 text-gray-500">Loading product prices...</p></div>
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