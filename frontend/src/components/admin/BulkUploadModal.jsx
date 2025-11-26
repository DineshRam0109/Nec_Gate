import React, { useState } from 'react';
import { bulkAddStudents, bulkAddStaff } from '../../services/admin';

const BulkUploadModal = ({ type, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);

  const handleFileUpload = async () => {
    if (!file) return;

    setLoading(true);
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim());
      const data = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim());
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = values[index];
        });
        return obj;
      });

      let result;
      if (type === 'students') {
        result = await bulkAddStudents(data);
      } else {
        result = await bulkAddStaff(data);
      }

      setResults(result.data.summary);
      onSuccess();
    } catch (error) {
      alert('Error uploading file: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Bulk Upload {type === 'students' ? 'Students' : 'Staff'}
          </h3>
        </div>

        <div className="p-6 space-y-4">
          {!results ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload CSV File
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="w-full border border-gray-300 rounded-lg p-2"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Required columns: full_name, email, {type === 'students' ? 'dept_id, batch_year' : 'dept_id, designation'}
                </p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-800 mb-2">CSV Format Example:</h4>
                <pre className="text-sm text-yellow-700 bg-yellow-100 p-2 rounded">
                  {type === 'students' 
                    ? 'full_name,email,phone_number,dept_id,batch_year\nJohn Doe,john@example.com,1234567890,1,2024'
                    : 'full_name,email,phone_number,dept_id,designation\nJane Smith,jane@example.com,1234567890,1,Professor'
                  }
                </pre>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFileUpload}
                  disabled={loading || !file}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Uploading...' : 'Upload & Process'}
                </button>
              </div>
            </>
          ) : (
            <div>
              <h4 className="font-medium text-gray-900 mb-4">Upload Results</h4>
              <div className="space-y-2">
                <p><strong>Total Attempted:</strong> {results.totalAttempted}</p>
                <p><strong>Successful:</strong> {results.successful}</p>
                <p><strong>Duplicates Skipped:</strong> {results.duplicatesSkipped}</p>
                <p><strong>Failed:</strong> {results.failed}</p>
                
                {results.errors.length > 0 && (
                  <div>
                    <p className="font-medium mt-4">Errors:</p>
                    <div className="max-h-40 overflow-y-auto border rounded-lg p-2">
                      {results.errors.map((error, index) => (
                        <p key={index} className="text-sm text-red-600">
                          {error.email}: {error.reason}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkUploadModal;
