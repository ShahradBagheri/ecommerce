import { useState, useEffect } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import Combobox from "../components/form/Combobox";
import { PencilIcon, TrashBinIcon } from "../icons";
import { apiService, ProductVariantResponse, ProductResponse, UnitResponse, ProductVariantSearchCriteria} from "../services/apiService";
import Input from "../components/form/input/InputField";
import InputNumber from "../components/form/input/InputNumber";
import FilterableTable, { FilterableTableColumn, FilterableTableRow } from "./Tables/FilterableTable";

export default function ProductVariantManagement() {
  const [productVariants, setProductVariants] = useState<ProductVariantResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [units, setUnits] = useState<UnitResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProductVariant, setEditingProductVariant] = useState<ProductVariantResponse | null>(null);
  const [formData, setFormData] = useState({name: "", productId: 0, amount: 0, unitId: 0, baseUnitAmount: 0 });
  const [saving, setSaving] = useState(false);
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<Record<string, string>>({
    Name: "",
    Product: "",
    Amount: "",
    Unit: "",
    baseUnitAmount: "",
  });

  const columns: FilterableTableColumn[] = [
    {
      key: "ID",
      label: "ID",
      filterable: false,
    },
    { key: "Name", label: "Name", type: "text", filterable: true },
    { key: "Product", label: "Product", type: "text", filterable: true },
    { key: "Amount", label: "Amount", type: "text", filterable: true },
    { key: "Unit", 
      label: "Unit", 
      type: "select",
      options: units.map((unit) => ({
        label: unit.name,
        value: unit.id.toString(),
      })), 
      filterable: true 
    },
    { key: "baseUnitAmount", label: "Base Unit Amount", type: "text", filterable: true },
    {
      key: "Actions",
      label: "Actions",
      filterable: false,
      render: (_value, row) => {
        const product = row.__raw as ProductVariantResponse;

        if (product.productStockType === "SHARED") {
          return null;
        }

        return (
          <div className="flex gap-3">
            <button
              onClick={() => handleEdit(product)}
              className="text-blue-600 hover:text-blue-800"
            >
              <PencilIcon />
            </button>

            <button
              onClick={() => handleDelete(row.ID as number)}
              className="text-red-600 hover:text-red-800"
            >
              <TrashBinIcon />
            </button>
          </div>
        );
      },
    }

  ]

  useEffect(() => {
    if (!units.length || !productVariants.length) return;

    setTableData(mapProductVariantsToRows(productVariants));
  }, [productVariants, units]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadData();
    }, 400);
    return () => clearTimeout(timeout);
  }, [filters, page]);

  const loadData = async () => {
    try {
      setTableLoading(true);

      const criteria: ProductVariantSearchCriteria = {
        name: filters.Name || "",
        productName: filters.Product || "",
        amount: filters.Amount ? Number(filters.Amount) : 0,
        unitId: filters.Unit ? Number(filters.Unit) : 0,
        baseUnitAmount: filters.baseUnitAmount ? Number(filters.baseUnitAmount) : 0,
      };

      const [p, u, response] = await Promise.all([
        apiService.getProducts(),
        apiService.getUnits(),
        apiService.searchProductVariant(criteria, page, pageSize),
      ]);

      setProducts(p);
      setUnits(u);

      setProductVariants(response.content);
      setTotal(response.totalElements);

    } catch (error) {
      console.error("Error loading product variants:", error);
      setTableError("Failed to load product variants");
    } finally {
      setTableLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productId || formData.amount <= 0 || !formData.unitId || formData.baseUnitAmount <= 0) {
      alert("Please fill in all required fields with valid values.\n\nRequired:\n- Select a product\n- Amount must be greater than 0\n- Select a unit\n- Base unit amount must be greater than 0");
      return;
    }

    try {
      setSaving(true);

      if (editingProductVariant) {
        await apiService.updateProductVariant({
          id: editingProductVariant.id,
          name: formData.name,
          productId: formData.productId,
          amount: formData.amount.toString(),
          unitId: formData.unitId,
          baseUnitAmount: formData.baseUnitAmount.toString(),
        });
      } else {
        await apiService.saveProductVariant({
          name: formData.name,
          productId: formData.productId,
          amount: formData.amount.toString(),
          unitId: formData.unitId,
          baseUnitAmount: formData.baseUnitAmount.toString(),
        });
      }

      await loadData();
      setShowForm(false);
      setEditingProductVariant(null);
      setFormData({name: "", productId: 0, amount: 0, unitId: 0, baseUnitAmount: 0 });
      alert("Product variant saved successfully!");
    } catch (error: any) {
      console.error("Error saving product variant:", error);
      alert(`Failed to save product variant: ${error.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const mapProductVariantsToRows = (products: ProductVariantResponse[]): FilterableTableRow[] =>
    products.map((p) => ({
      ID: p.id,
      Name: p.name,
      Product: p.productName,
      Amount: p.amount,
      Unit: findUnitName(p.unitId),
      baseUnitAmount: p.baseUnitAmount,
      productStockType: p.productStockType,
      Actions: p.id,
      __raw: p,
  }));

  const handleEdit = (productVariant: ProductVariantResponse) => {
    setEditingProductVariant(productVariant);
    setFormData({
      name: productVariant.name,
      productId: productVariant.productId,
      amount: productVariant.amount,
      unitId: productVariant.unitId,
      baseUnitAmount: productVariant.baseUnitAmount,
    });
    setShowForm(true);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product variant?")) return;
    try {
      await apiService.deleteProductVariant(id);
      await loadData();
    } catch (error) {
      console.error("Error deleting product variant:", error);
      alert("Failed to delete product variant");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProductVariant(null);
    setFormData({name: "", productId: 0, amount: 0, unitId: 0, baseUnitAmount: 0 });
  };

const findUnitName = (id: number | string) => {
  const numericId = Number(id);

  console.log("findUnitName called with id:", id, "numeric:", numericId);
  console.log("Available units:", units);

  const unit = units.find((u) => u.id === numericId);

  console.log("Matched unit:", unit);

  return unit?.name || "Unknown";
};

  const handleEditById = (product: ProductResponse) => {
    
  }

  return (
    <div>
      <PageMeta title="Product Variant Management | Admin Dashboard" description="Manage product variants" />
      <PageBreadcrumb pageTitle="Product Variant Management" />

      <div className="space-y-6">
        <ComponentCard title="Product Variants">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage your product variants</p>
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Product Variant</button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{editingProductVariant ? "Edit Product Variant" : "Add New Product Variant"}</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                 <div>
                  <Input
                    label="Name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((s) => ({ ...s, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Product</label>
                  <Combobox
                    options={products.map(product => ({ value: product.id.toString(), label: product.name }))}
                    value={formData.productId.toString()}
                    onChange={(value) => setFormData((s) => ({ ...s, productId: Number(value) }))}
                    placeholder="Select product"
                  />
                </div>
                <div>
                  <InputNumber
                    label="Amount"
                    value={formData.amount}
                    step={0.01}
                    onChange={(value) =>
                      setFormData((s) => ({ ...s, amount: value ?? 0 }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Unit</label>
                  <Combobox
                    options={units.map(unit => ({ value: unit.id.toString(), label: `${unit.name} (${unit.shortName})` }))}
                    value={formData.unitId.toString()}
                    onChange={(value) => setFormData((s) => ({ ...s, unitId: Number(value) }))}
                    placeholder="Select unit"
                  />
                </div>
                <div>
                  <InputNumber
                    label="Base Unit Amount"
                    value={formData.baseUnitAmount}
                    step={0.01}
                    onChange={(value) =>
                      setFormData((s) => ({ ...s, baseUnitAmount: value ?? 0 }))
                    }
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{saving ? "Saving..." : (editingProductVariant ? "Update" : "Create")}</button>
                  <button type="button" onClick={handleCancel} className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
                </div>
              </form>
            </div>
          )}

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
        </ComponentCard>
      </div>
    </div>
  );
}