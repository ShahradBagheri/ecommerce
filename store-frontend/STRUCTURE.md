# Store Frontend - Multi-Page E-commerce Application

## Project Structure

The store-frontend has been restructured as a complete multi-page e-commerce application with proper routing and state management.

### Directory Structure

```
src/
├── pages/                 # Page components (route-level)
│   ├── FrontPage.tsx     # Home/landing page
│   ├── LoginPage.tsx     # User login
│   ├── SignupPage.tsx    # User registration
│   ├── ProductPage.tsx   # Single product details view
│   ├── SearchProductsPage.tsx  # Product search and filtering
│   ├── CheckoutPage.tsx  # Shopping cart & checkout process
│   └── ProfilePage.tsx   # User profile and order history
├── layout/              # Layout components
│   └── Layout.tsx       # Main layout with navbar, menu, and footer
├── components/          # Reusable UI components
├── contexts/            # Context API for state management
│   ├── AuthContext.tsx  # Authentication state
│   └── ThemeContext.tsx # Dark/light theme
├── hooks/              # Custom React hooks
├── i18n/              # Internationalization config
├── App.tsx            # App router configuration
└── main.tsx           # Entry point with providers
```

## Features

### Pages Included

1. **FrontPage** (`/`)
   - Hero slideshow with featured products
   - Product recommendations in groups
   - Image links to categories

2. **LoginPage** (`/login`)
   - Email and password fields
   - Link to signup page
   - Error handling

3. **SignupPage** (`/signup`)
   - User registration form
   - Email verification
   - Password confirmation
   - Link to login page

4. **ProductPage** (`/product/:productId`)
   - Product image gallery
   - Detailed product information
   - Rating and reviews
   - Quantity selection
   - Add to cart functionality

5. **SearchProductsPage** (`/search`)
   - Search by query parameter `?q=search-term`
   - Filter by category `?category=electronics`
   - Sort options (relevance, price, rating, newest)
   - Product grid display
   - Pagination

6. **CheckoutPage** (`/checkout`)
   - Multi-step checkout process:
     - Step 1: Shipping information
     - Step 2: Delivery address
     - Step 3: Payment details
   - Order summary with cart items
   - Total price calculation with tax and shipping

7. **ProfilePage** (`/profile`)
   - Edit personal information
   - Order history with status tracking
   - Account statistics
   - Quick actions (track order, wishlist, change password)

### Context API Integration

#### AuthContext (`contexts/AuthContext.tsx`)
- User login/logout functionality
- User signup
- Authentication state management
- Error handling
- Loading states

#### ThemeContext (already existing)
- Dark/light mode toggle

## Routing Configuration

The application uses React Router v7 with the following structure:

```javascript
// Routes with Layout (navbar, menu, footer)
/ → FrontPage
/product/:productId → ProductPage
/search → SearchProductsPage
/checkout → CheckoutPage
/profile → ProfilePage

// Routes without Layout (full page auth pages)
/login → LoginPage
/signup → SignupPage
```

## State Management

### Authentication Flow
1. User navigates to `/signup` or `/login`
2. Form submission calls `signup()` or `login()` from AuthContext
3. On success, user is stored in context and token is saved to localStorage
4. User can access protected routes and view profile page

### Theme Management
- ThemeContext handles dark/light mode
- Persisted in localStorage

## Internationalization (i18n)

The application supports multiple languages with react-i18next:
- English (en)
- Farsi (fa) - RTL support

Translation keys are used throughout components:
- `auth.*` - Authentication related
- `product.*` - Product related
- `checkout.*` - Checkout related
- `profile.*` - Profile related
- `common.*` - Common UI text

## API Integration Points (TODO)

The following endpoints need to be implemented in the backend:

1. **Authentication**
   - POST `/auth/login` - User login
   - POST `/auth/signup` - User registration

2. **Products**
   - GET `/product/:id` - Get product details
   - GET `/products/search?q=term` - Search products
   - GET `/products/search?category=cat` - Filter by category

3. **Orders**
   - GET `/orders` - Get user's order history
   - POST `/orders` - Create new order
   - GET `/orders/:id` - Get order details

4. **User Profile**
   - GET `/profile` - Get user profile
   - PUT `/profile` - Update user profile
   - PUT `/profile/password` - Change password

## Styling

- **Tailwind CSS** for utility-first styling
- **Dark mode** support via theme context
- **Responsive design** for mobile, tablet, and desktop
- **RTL support** for Farsi language

## Component Usage

### Layout Component
Wraps all pages that need navbar, menu, and footer:
```jsx
<Route element={<Layout />}>
  <Route path="/" element={<FrontPage />} />
  {/* ... other routes ... */}
</Route>
```

### Using AuthContext
```jsx
import { useAuth } from '../contexts/AuthContext'

function MyComponent() {
  const { user, login, logout, isAuthenticated } = useAuth()
  // ...
}
```

### Using Translations
```jsx
import { useTranslation } from 'react-i18next'

function MyComponent() {
  const { t } = useTranslation()
  return <h1>{t('common.welcome')}</h1>
}
```

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Next Steps

1. Connect all API endpoints to backend
2. Implement shopping cart functionality
3. Add payment gateway integration
4. Add wishlist feature
5. Add product reviews and ratings
6. Implement order tracking
7. Add admin dashboard features
