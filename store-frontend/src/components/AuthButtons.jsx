// src/components/AuthMenu.jsx
import { useState } from "react";
import { User } from "lucide-react"; // npm i lucide-react
import { useTranslation } from 'react-i18next'

export default function AuthButtons() {
  const { t } = useTranslation()
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogin = () => {
    // Replace with actual login page navigation
    // window.location.href = "/login";
    setIsLoggedIn(true); 
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setDropdownOpen(false);
  };

  return (
    <div className="flex justify-end">
      {!isLoggedIn ? (
        <button
          onClick={handleLogin}
          className="h-10 px-4 border rounded-lg hover:opacity-80 transition-colors duration-200 flex items-center"
          style={{
            backgroundColor: 'var(--button-bg)',
            borderColor: 'var(--input-border)',
            color: 'var(--text-color)'
          }}
        >
          {t('auth.loginSignup')}
        </button>
      ) : (
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="h-10 w-10 rounded-lg hover:opacity-80 transition-colors duration-200 flex items-center justify-center border"
            style={{ backgroundColor: 'var(--button-bg)', borderColor: 'var(--input-border)' }}
          >
            <User size={20} style={{ color: 'var(--text-color)' }} />
          </button>
          {dropdownOpen && (
            <div className="absolute left-0 mt-2 w-40 border rounded-lg shadow-lg z-50" style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--input-border)'
            }}>
              <button
                onClick={() => {
                  // Navigate to profile page
                  alert("Go to profile page");
                  setDropdownOpen(false);
                }}
                className="block w-full text-left px-4 py-2 hover:opacity-80"
                style={{ color: 'var(--text-color)' }}
              >
                {t('auth.profile')}
              </button>
              <button
                onClick={handleLogout}
                className="block w-full text-left px-4 py-2 hover:opacity-80"
                style={{ color: 'var(--text-color)' }}
              >
                {t('auth.logoutButton')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}