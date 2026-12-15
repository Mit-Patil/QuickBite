import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import Login from './pages/Login';
import CustomerHome from './pages/customer/CustomerHome';
import RestaurantDashboard from './pages/restaurant-owner/RestaurantDashboard';
import CustomerRegister from './pages/customer/CustomerRegister';
import RestaurantOwnerRegister from './pages/restaurant-owner/RestaurantOwnerRegister';
import DeliveryPartnerRegister from './pages/delivery/DeliveryPartnerRegister';
import DeliveryHome from './pages/delivery/DeliveryHome';
import CustomerLayout from './pages/customer/CustomerLayout';
import AddressesPage from './pages/customer/AddressesPage';
import ProfilePage from './pages/customer/ProfilePage';
import RestaurantLayout from './pages/restaurant-owner/RestaurantLayout';
import RestaurantProfilePage from './pages/restaurant-owner/ProfilePage';
import DeliveryLayout from './pages/delivery/DeliveryLayout';
import DeliveryProfilePage from './pages/delivery/ProfilePage';
import RestaurantDetailPage from './pages/customer/RestaurantDetailPage';
import RestaurantFormPage from './pages/restaurant-owner/RestaurantFormPage';
import MenuPage from './pages/restaurant-owner/MenuPage';
import MenuItemFormPage from './pages/restaurant-owner/MenuItemFormPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrderConfirmationPage from './pages/customer/OrderConfirmationPage';
import OrdersPage from './pages/customer/OrdersPage';
import RestaurantOrdersPage from './pages/restaurant-owner/OrdersPage';
import MapTest from './pages/customer/MapTest';
import AuthLayout from './components/AuthLayout';
import DeliveryHistoryPage from './pages/delivery/HistoryPage';
import AdminLayout from './pages/admin/AdminLayout';
import RiderHistoryPage from './pages/admin/RiderHistoryPage';
import Unauthorized from './pages/Unauthorized';
import NotFound from './pages/NotFound';
import DashboardPage from './pages/admin/DashboardPage';
import UsersPage from './pages/admin/UsersPage';
import RestaurantsPage from './pages/admin/RestaurantsPage';
import { GuestOnly, HomeRedirect } from './auth/EntryRoutes';

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="*" element={<NotFound />} />

      <Route element={<GuestOnly />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register/customer" element={<CustomerRegister />} />
          <Route path="/register/restaurant" element={<RestaurantOwnerRegister />} />
          <Route path="/register/delivery-partner" element={<DeliveryPartnerRegister />} />
        </Route>
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="rider-history" element={<RiderHistoryPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="restaurants" element={<RestaurantsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path = "/customer"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <CustomerLayout />
          </ProtectedRoute>
        }
      >
      <Route index element={<CustomerHome />} />
      <Route path="addresses" element={<AddressesPage />} /> 
      <Route path="profile" element={<ProfilePage />} />
      <Route path="restaurant/:id" element={<RestaurantDetailPage />} />
      <Route path="cart" element={<CartPage />} />
      <Route path="checkout" element={<CheckoutPage />} />
      <Route path="orders/:orderId" element={<OrderConfirmationPage />} />
      <Route path="orders" element={<OrdersPage />} />
      <Route path="maptest" element={<MapTest />} />
      <Route path="*" element={<NotFound />} />
      </Route>

      <Route 
        path='/restaurant'
        element={
          <ProtectedRoute allowedRoles={['RESTAURANT_OWNER']}>
            <RestaurantLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RestaurantDashboard />} />
        <Route path='profile' element={<RestaurantProfilePage />} />
        <Route path="new" element={<RestaurantFormPage />} />
        <Route path=":id/edit" element={<RestaurantFormPage />} />
        <Route path=":id/menu" element={<MenuPage />} />
        <Route path=":id/menu/new" element={<MenuItemFormPage />} />
        <Route path=":id/menu/:menuItemId/edit" element={<MenuItemFormPage />} />
        <Route path=":id/orders" element={<RestaurantOrdersPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>  

      <Route 
        path="/delivery"
        element={
          <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
            <DeliveryLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DeliveryHome />}/>
        <Route path='profile' element={<DeliveryProfilePage />}/>
        <Route path='history' element={<DeliveryHistoryPage />}/>
        <Route path="*" element={<NotFound />} />
      </Route>

    </Routes>
  );
}

export default App;