import React, { useState } from 'react';
import { User, Mail, Phone, Shield, Bell, Moon, Sun, LogOut, CreditCard as Edit3, Camera, Copy, ExternalLink, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { NeuCard } from '../components/common/NeuCard';
import { NeuButton } from '../components/common/NeuButton';
import { useNavigate } from 'react-router-dom';

export const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getKYCStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'text-green-600 bg-green-100 dark:bg-green-900/30';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
      case 'rejected':
        return 'text-red-600 bg-red-100 dark:bg-red-900/30';
      default:
        return 'text-neutral-600 bg-neutral-100 dark:bg-neutral-800';
    }
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText('ALGO123...ABC456');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy address:', err);
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfileImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleViewOnAlgoExplorer = () => {
    window.open('https://algoexplorer.io/address/ALGO123ABC456', '_blank');
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          Profile
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          Manage your account settings
        </p>
      </div>

      {/* Profile Card */}
      <NeuCard className="p-6">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto overflow-hidden">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white font-bold text-2xl">
                  {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                </span>
              )}
            </div>
            <label className="absolute bottom-0 right-1/2 transform translate-x-8 translate-y-2 w-8 h-8 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center shadow-neu-sm cursor-pointer hover:shadow-neu-md transition-shadow">
              <Camera className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
          
          <div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              {user?.firstName} {user?.lastName}
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400">
              {user?.email}
            </p>
          </div>

          <div className="flex items-center justify-center space-x-2">
            <Shield className="w-4 h-4 text-neutral-500" />
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getKYCStatusColor(user?.kycStatus || '')}`}>
              {user?.kycStatus === 'verified' ? 'Verified' : 
               user?.kycStatus === 'pending' ? 'Verification Pending' : 
               'Not Verified'}
            </span>
          </div>
        </div>
      </NeuCard>

      {/* Wallet Info */}
      <NeuCard className="p-4">
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
          Wallet Information
        </h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">Wallet Address:</span>
            <div className="flex items-center space-x-2">
              <span className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                ALGO123...ABC456
              </span>
              <button 
                onClick={handleCopyAddress}
                className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded transition-colors"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <Copy className="w-4 h-4 text-neutral-500" />
                )}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">Network:</span>
            <span className="text-neutral-900 dark:text-neutral-100">Algorand Mainnet</span>
          </div>
          <button 
            onClick={handleViewOnAlgoExplorer}
            className="flex items-center space-x-2 text-primary-500 hover:text-primary-600 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span className="text-sm">View on AlgoExplorer</span>
          </button>
        </div>
      </NeuCard>

      {/* Personal Information */}
      <NeuCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
            Personal Information
          </h3>
          <button 
            onClick={() => setIsEditing(!isEditing)}
            className="p-2 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors"
          >
            <Edit3 className="w-4 h-4 text-neutral-500" />
          </button>
        </div>
        
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Full Name</p>
              {isEditing ? (
                <input 
                  type="text" 
                  defaultValue={`${user?.firstName} ${user?.lastName}`}
                  className="font-medium text-neutral-900 dark:text-neutral-100 bg-transparent border-b border-neutral-300 dark:border-neutral-600 focus:outline-none focus:border-primary-500"
                />
              ) : (
                <p className="font-medium text-neutral-900 dark:text-neutral-100">
                  {user?.firstName} {user?.lastName}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center">
              <Mail className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Email Address</p>
              {isEditing ? (
                <input 
                  type="email" 
                  defaultValue={user?.email}
                  className="font-medium text-neutral-900 dark:text-neutral-100 bg-transparent border-b border-neutral-300 dark:border-neutral-600 focus:outline-none focus:border-primary-500"
                />
              ) : (
                <p className="font-medium text-neutral-900 dark:text-neutral-100">
                  {user?.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center">
              <Phone className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Phone Number</p>
              {isEditing ? (
                <input 
                  type="tel" 
                  defaultValue={user?.phone}
                  className="font-medium text-neutral-900 dark:text-neutral-100 bg-transparent border-b border-neutral-300 dark:border-neutral-600 focus:outline-none focus:border-primary-500"
                />
              ) : (
                <p className="font-medium text-neutral-900 dark:text-neutral-100">
                  {user?.phone}
                </p>
              )}
            </div>
          </div>
        </div>
        
        {isEditing && (
          <div className="flex space-x-3 mt-4">
            <NeuButton 
              size="sm" 
              onClick={() => {
                setIsEditing(false);
                // Here you would save the changes
                alert('Profile updated successfully!');
              }}
            >
              Save Changes
            </NeuButton>
            <NeuButton 
              size="sm" 
              variant="secondary" 
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </NeuButton>
          </div>
        )}
      </NeuCard>

      {/* Settings */}
      <NeuCard className="p-4">
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
          Settings
        </h3>
        
        <div className="space-y-4">
          {/* Notifications */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center">
                <Bell className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              </div>
              <div>
                <p className="font-medium text-neutral-900 dark:text-neutral-100">Notifications</p>
                <p className="text-sm text-neutral-500">Push notifications and alerts</p>
              </div>
            </div>
            <button
              onClick={() => setNotifications(!notifications)}
              className={`w-12 h-6 rounded-full transition-colors ${
                notifications ? 'bg-primary-500' : 'bg-neutral-300 dark:bg-neutral-600'
              }`}
            >
              <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                notifications ? 'transform translate-x-6' : 'transform translate-x-0.5'
              }`} />
            </button>
          </div>

          {/* Theme Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center">
                {theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                ) : (
                  <Sun className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                )}
              </div>
              <div>
                <p className="font-medium text-neutral-900 dark:text-neutral-100">
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </p>
                <p className="text-sm text-neutral-500">Toggle app appearance</p>
              </div>
            </div>
            <NeuButton
              size="sm"
              variant="secondary"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </NeuButton>
          </div>
        </div>
      </NeuCard>

      {/* Security Actions */}
      <NeuCard className="p-4">
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
          Security
        </h3>
        
        <div className="space-y-3">
          <NeuButton className="w-full" variant="secondary">
            Change Password
          </NeuButton>
          <NeuButton className="w-full" variant="secondary">
            Enable 2FA
          </NeuButton>
          <NeuButton className="w-full" variant="secondary">
            Backup Wallet
          </NeuButton>
        </div>
      </NeuCard>

      {/* Logout */}
      <NeuButton
        className="w-full"
        variant="outline"
        onClick={handleLogout}
      >
        <LogOut className="w-5 h-5" />
        Sign Out
      </NeuButton>
    </div>
  );
};