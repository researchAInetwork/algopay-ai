import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, AlertCircle, Camera } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { NeuCard } from '../../components/common/NeuCard';
import { NeuButton } from '../../components/common/NeuButton';

export const KYC: React.FC = () => {
  const [step, setStep] = useState(1);
  const [uploadedDocs, setUploadedDocs] = useState({
    idFront: false,
    idBack: false,
    selfie: false,
  });
  const [loading, setLoading] = useState(false);
  
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const handleDocUpload = (docType: keyof typeof uploadedDocs) => {
    // Simulate document upload
    setUploadedDocs(prev => ({ ...prev, [docType]: true }));
  };

  const handleSubmitKYC = async () => {
    setLoading(true);
    // Simulate KYC submission
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    if (user) {
      updateUser({ ...user, kycStatus: 'verified' });
    }
    
    setLoading(false);
    navigate('/dashboard');
  };

  const allDocsUploaded = Object.values(uploadedDocs).every(Boolean);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 px-4 py-8">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
            Identity Verification
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400">
            Upload your documents to verify your identity
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((stepNum) => (
              <div key={stepNum} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                  step >= stepNum 
                    ? 'bg-primary-500 text-white' 
                    : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500'
                }`}>
                  {stepNum}
                </div>
                {stepNum < 3 && (
                  <div className={`w-8 h-1 mx-2 ${
                    step > stepNum ? 'bg-primary-500' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Document Upload */}
        <div className="space-y-4">
          {/* ID Front */}
          <NeuCard className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  uploadedDocs.idFront ? 'bg-green-100 text-green-600' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                }`}>
                  {uploadedDocs.idFront ? <CheckCircle className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    ID Front Side
                  </h3>
                  <p className="text-sm text-neutral-500">
                    Upload the front of your ID
                  </p>
                </div>
              </div>
              <NeuButton
                size="sm"
                variant={uploadedDocs.idFront ? 'secondary' : 'primary'}
                onClick={() => handleDocUpload('idFront')}
              >
                <Upload className="w-4 h-4" />
                {uploadedDocs.idFront ? 'Uploaded' : 'Upload'}
              </NeuButton>
            </div>
          </NeuCard>

          {/* ID Back */}
          <NeuCard className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  uploadedDocs.idBack ? 'bg-green-100 text-green-600' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                }`}>
                  {uploadedDocs.idBack ? <CheckCircle className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    ID Back Side
                  </h3>
                  <p className="text-sm text-neutral-500">
                    Upload the back of your ID
                  </p>
                </div>
              </div>
              <NeuButton
                size="sm"
                variant={uploadedDocs.idBack ? 'secondary' : 'primary'}
                onClick={() => handleDocUpload('idBack')}
              >
                <Upload className="w-4 h-4" />
                {uploadedDocs.idBack ? 'Uploaded' : 'Upload'}
              </NeuButton>
            </div>
          </NeuCard>

          {/* Selfie */}
          <NeuCard className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  uploadedDocs.selfie ? 'bg-green-100 text-green-600' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                }`}>
                  {uploadedDocs.selfie ? <CheckCircle className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    Selfie Photo
                  </h3>
                  <p className="text-sm text-neutral-500">
                    Take a selfie for verification
                  </p>
                </div>
              </div>
              <NeuButton
                size="sm"
                variant={uploadedDocs.selfie ? 'secondary' : 'primary'}
                onClick={() => handleDocUpload('selfie')}
              >
                <Camera className="w-4 h-4" />
                {uploadedDocs.selfie ? 'Taken' : 'Take'}
              </NeuButton>
            </div>
          </NeuCard>
        </div>

        {/* Info Card */}
        <NeuCard className="p-4 mt-6 bg-blue-50 dark:bg-blue-900/20">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900 dark:text-blue-100">
                Verification Process
              </h4>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                Your documents will be reviewed within 24 hours. You'll receive an email once verification is complete.
              </p>
            </div>
          </div>
        </NeuCard>

        {/* Submit Button */}
        <div className="mt-8">
          <NeuButton
            className="w-full"
            disabled={!allDocsUploaded}
            loading={loading}
            onClick={handleSubmitKYC}
          >
            Submit for Verification
          </NeuButton>
        </div>
      </div>
    </div>
  );
};