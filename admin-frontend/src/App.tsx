import { BrowserRouter as Router, Routes, Route } from "react-router";
import SignIn from "./pages/AuthPages/SignIn";
import NotFound from "./pages/OtherPage/NotFound";
import AppLayout from "./layout/AppLayout";
import { ScrollToTop } from "./components/common/ScrollToTop";
import Home from "./pages/Dashboard/Home";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import CategoryManagement from "./pages/CategoryManagement";
import SubcategoryManagement from "./pages/SubcategoryManagement";
import UnitManagement from "./pages/UnitManagement";
import MovementTypeManagement from "./pages/MovementTypeManagement";
import ProductManagement from "./pages/ProductManagement";
import ProductPriceManagement from "./pages/ProductPriceManagement";
import ProductStockManagement from "./pages/ProductStockManagement";
import ProductVariantManagement from "./pages/ProductVariantManagement";
import StockMovementManagement from "./pages/StockMovementManagement";
import ShowcaseItemManagement from "./pages/ShowcaseItemManagement";
import OrderManagement from "./pages/OrderManagement";
import InvoiceManagement from "./pages/InvoiceManagement";
import StoreManagement from "./pages/StoreManagement";

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <Routes>
          {/* Auth Routes */}
          <Route path="/signin" element={<SignIn />} />
          <Route path="/auth/login" element={<SignIn />} />
          {/* Protected Dashboard Layout */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Home />} />
            <Route path="category" element={<CategoryManagement />} />
            <Route path="subcategory" element={<SubcategoryManagement />} />
            <Route path="unit" element={<UnitManagement />} />
            <Route path="movement-type" element={<MovementTypeManagement />} />
            <Route path="product" element={<ProductManagement />} />
            <Route path="showcase-item" element={<ShowcaseItemManagement />} />
            <Route path="product-price" element={<ProductPriceManagement />} />
            <Route path="product-stock" element={<ProductStockManagement />} />
            <Route path="product-variant" element={<ProductVariantManagement />} />
            <Route path="stock-movement" element={<StockMovementManagement />} />
            <Route path="order" element={<OrderManagement />} />
            <Route path="invoice" element={<InvoiceManagement />} />
            <Route path="store-management" element={<StoreManagement />} />
          </Route>

          {/* Fallback Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
