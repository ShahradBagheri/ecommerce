import { useState, useEffect } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import Combobox from "../components/form/Combobox";
import { PencilIcon, TrashBinIcon } from "../icons";
import { apiService, ProductStockResponse, ProductResponse, ProductVariantResponse, UnitResponse } from "../services/apiService";
import FilterableTable, { FilterableTableColumn, FilterableTableRow } from "./Tables/FilterableTable";

export default function ProductStockManagement() {
  const [productStocks, setProductStocks] = useState<ProductStockResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [productVariants, setProductVariants] = useState<ProductVariantResponse[]>([]);
  const [units, setUnits] = useState<UnitResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProductStock, setEditingProductStock] = useState<ProductStockResponse | null>(null);
  const [formData, setFormData] = useState({ productId: 0, quantity: 0, productVariantId: 0 });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
    const [filters, setFilters] = useState<Record<string, string>>({
    productVariantName: "",
    productName: "",
  });
  const columns: FilterableTableColumn[] = [
    {
      key: "ID",
      label: "ID",
      filterable: false,
    },
    { key: "productName", label: "Product Name", type: "text", filterable: true },
    { key: "productVariantName", label: "Product Variant Name", type: "text", filterable: true },
    { key: "Quantity", label: "Quantity", type: "text", filterable: false },
  ];
  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };
  

  useEffect(() => {
    loadData();
  }, [filters, page]);

  const loadData = async () => {
    try {
      setTableLoading(true);
      const [ps, p, pv, u] = await Promise.all([apiService.getProductStocks(), apiService.getProducts(), apiService.getProductVariants(), apiService.getUnits()]);
      setProductStocks(ps);
      setProducts(p);
      setProductVariants(pv);
      setUnits(u);
      const response = await apiService.productStockSearch(filters.productName ,filters.productVariantName,page, pageSize)
      setTableData(mapProductStocksToRows(response.content));
      setTotal(response.totalElements);
    } catch (error) {
      console.error("Error loading product stocks:", error);
      alert("Failed to load product stocks");
    } finally {
      setTableLoading(false);
    }
  };

const mapProductStocksToRows = (productStocks: ProductStockResponse[]): FilterableTableRow[] =>
  productStocks.map((p) => ({
    ID: p.id,
    productName: p.productName,
    productVariantName: p.productVariantName,
    Quantity: p.quantity,
    __raw: p,
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productId || !formData.productVariantId || formData.quantity < 0) return;

    try {
      setSaving(true);

      if (editingProductStock) {
        await apiService.updateProductStock({
          id: editingProductStock.id,
          productId: formData.productId,
          quantity: formData.quantity,
          productVariantId: formData.productVariantId,
        });
      } else {
        await apiService.saveProductStock({
          productId: formData.productId,
          quantity: formData.quantity,
          productVariantId: formData.productVariantId,
        });
      }

      await loadData();
      setShowForm(false);
      setEditingProductStock(null);
      setFormData({ productId: 0, quantity: 0, productVariantId: 0 });
    } catch (error) {
      console.error("Error saving product stock:", error);
      alert("Failed to save product stock");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageMeta title="Product Stock Management | Admin Dashboard" description="Manage product stocks" />
      <PageBreadcrumb pageTitle="Product Stock Management" />

      <div className="space-y-6">
        <ComponentCard title="Product Stocks">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage your product stocks</p>
          </div>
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